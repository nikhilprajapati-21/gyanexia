import mongoose from "mongoose";
import crypto from "crypto";
import Razorpay from "razorpay";

import Registration from "../models/Registration.js";
import Competition from "../models/Competition.js";
import User from "../models/User.js";
import generateRegistrationId from "../utils/generateRegistrationId.js";

/*
 * ==========================================
 * RAZORPAY CLIENT
 * ==========================================
 */

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/*
 * Student-facing registration reads deliberately exclude payment and internal
 * administration data. Those details remain available through the protected
 * administrator endpoint, while a student can still see their confirmed
 * competition and registration ID.
 */
const toStudentRegistration = (registration) => ({
  _id: registration._id,
  registrationId: registration.registrationId,
  name: registration.name,
  mobileNumber: registration.mobileNumber,
  class: registration.class,
  medium: registration.medium,
  schoolOrCoaching: registration.schoolOrCoaching,
  parentName: registration.parentName,
  parentMobileNumber: registration.parentMobileNumber,
  registeredAt: registration.registeredAt,
  createdAt: registration.createdAt,
  competition: registration.competition,
});

const capitalizeName = (value) => String(value || "")
  .trim()
  .replace(/(^|[\s'-])([a-z])/g, (_match, prefix, letter) => `${prefix}${letter.toUpperCase()}`);

const validateEditableRegistration = (values) => {
  const name = capitalizeName(values.name);
  const parentName = capitalizeName(values.parentName);
  const mobileNumber = String(values.mobileNumber || "").trim();
  const parentMobileNumber = String(values.parentMobileNumber || "").trim();
  const schoolOrCoaching = String(values.schoolOrCoaching || "").trim();
  const medium = String(values.medium || "").trim();

  if (name.length < 2 || name.length > 80) return { error: "Student name must be between 2 and 80 characters." };
  if (parentName.length < 2 || parentName.length > 80) return { error: "Parent or guardian name must be between 2 and 80 characters." };
  if (!/^[6-9]\d{9}$/.test(mobileNumber)) return { error: "Enter a valid 10-digit student mobile number." };
  if (!/^[6-9]\d{9}$/.test(parentMobileNumber)) return { error: "Enter a valid 10-digit parent mobile number." };
  if (!schoolOrCoaching || schoolOrCoaching.length > 150) return { error: "School or coaching name is required and must not exceed 150 characters." };
  if (!["Hindi", "English"].includes(medium)) return { error: "Medium must be Hindi or English." };

  return { values: { name, parentName, mobileNumber, parentMobileNumber, schoolOrCoaching, medium } };
};


/*
 * ==========================================
 * CREATE REGISTRATION + RAZORPAY ORDER
 * ==========================================
 */

export const createRegistration = async (
  request,
  response,
  next
) => {
  try {
    const {
      competitionId,
      parentName,
      parentMobileNumber,
    } = request.body;

    /*
     * ------------------------------------------
     * VALIDATION
     * ------------------------------------------
     */

    if (
      !competitionId ||
      !mongoose.Types.ObjectId.isValid(
        competitionId
      )
    ) {
      return response.status(400).json({
        message:
          "A valid competition is required.",
      });
    }

    if (!parentName?.trim()) {
      return response.status(400).json({
        message:
          "Parent/Guardian name is required.",
      });
    }

    if (!parentMobileNumber?.trim()) {
      return response.status(400).json({
        message:
          "Parent/Guardian mobile number is required.",
      });
    }


    /*
     * ------------------------------------------
     * LOGGED-IN STUDENT
     * ------------------------------------------
     */

    const student = request.user;

    if (!student) {
      return response.status(401).json({
        message:
          "Please login before registering.",
      });
    }

    if (student.role !== "student") {
      return response.status(403).json({
        message:
          "Only student accounts can register for competitions.",
      });
    }


    /*
     * ------------------------------------------
     * FIND COMPETITION
     * ------------------------------------------
     */

    const competition =
      await Competition.findById(
        competitionId
      );

    if (!competition) {
      return response.status(404).json({
        message:
          "Competition not found.",
      });
    }


    /*
     * ------------------------------------------
     * CHECK COMPETITION STATUS
     * ------------------------------------------
     */

    if (
      !competition.registrationOpen ||
      competition.status !== "open"
    ) {
      return response.status(400).json({
        message:
          "Registration is currently closed for this competition.",
      });
    }


    /*
     * ------------------------------------------
     * CHECK CLASS ELIGIBILITY
     * ------------------------------------------
     */

    const studentClass =
      String(student.class || "").trim();

    const eligibleClasses =
      Array.isArray(
        competition.eligibleClasses
      )
        ? competition.eligibleClasses.map(
            (item) =>
              String(item).trim()
          )
        : [];

    if (
      !studentClass ||
      !eligibleClasses.includes(
        studentClass
      )
    ) {
      return response.status(403).json({
        message:
          "You are not eligible for this competition.",
      });
    }


    /*
     * ------------------------------------------
     * CHECK EXISTING REGISTRATION
     * ------------------------------------------
     */

    let registration =
      await Registration.findOne({
        competition:
          competition._id,
        student:
          student._id,
      });


    /*
     * ------------------------------------------
     * ALREADY PAID
     * ------------------------------------------
     */

    if (
      registration &&
      (registration.paymentStatus === "paid" ||
        registration.confirmationStatus === "confirmed")
    ) {
      return response.status(409).json({
        message:
          "You are already registered for this competition.",
        registration,
      });
    }


    /*
     * ------------------------------------------
     * PAYMENT AMOUNT
     * ------------------------------------------
     */

    const paymentAmount =
      Number(
        competition.registrationFee
      );

    if (
      !Number.isFinite(
        paymentAmount
      ) ||
      paymentAmount <= 0
    ) {
      return response.status(400).json({
        message:
          "Invalid registration fee. Please contact the administrator.",
      });
    }


    /*
     * ------------------------------------------
     * CREATE / REUSE REGISTRATION
     * ------------------------------------------
     */

    if (!registration) {

      registration =
        await Registration.create({
          competition:
            competition._id,

          student:
            student._id,

          name:
            String(
              student.name || ""
            ).trim(),

          mobileNumber:
            String(
              student.mobileNumber || ""
            ).trim(),

          class:
            studentClass,

          medium:
            String(
              student.medium || ""
            ).trim(),

          schoolOrCoaching:
            String(
              student.schoolOrCoaching || ""
            ).trim(),

          parentName:
            parentName.trim(),

          parentMobileNumber:
            parentMobileNumber.trim(),

          paymentStatus:
            "pending",

          paymentAmount,

          registeredAt:
            null,
        });

    } else {

      /*
       * Existing pending registration.
       * Reuse it for a new payment attempt.
       */

      registration.parentName =
        parentName.trim();

      registration.parentMobileNumber =
        parentMobileNumber.trim();

      registration.paymentAmount =
        paymentAmount;

      registration.paymentStatus =
        "pending";

      registration.razorpayPaymentId =
        "";

      registration.razorpaySignature =
        "";

      await registration.save();
    }


    /*
     * ------------------------------------------
     * CREATE RAZORPAY ORDER
     * ------------------------------------------
     */

    const razorpayOrder =
      await razorpay.orders.create({
        amount:
          Math.round(
            paymentAmount * 100
          ),

        currency:
          "INR",

        receipt:
          `registration_${registration._id}`,

        notes: {
          registrationId:
            registration._id.toString(),

          competitionId:
            competition._id.toString(),

          studentId:
            student._id.toString(),
        },
      });


    /*
     * ------------------------------------------
     * SAVE ORDER ID
     * ------------------------------------------
     */

    registration.razorpayOrderId =
      razorpayOrder.id;

    await registration.save();


    /*
     * ------------------------------------------
     * RESPONSE
     * ------------------------------------------
     */

    return response.status(201).json({

      message:
        "Registration created successfully. Please complete payment.",

      registration: {
        _id:
          registration._id,

        paymentStatus:
          registration.paymentStatus,

        paymentAmount:
          registration.paymentAmount,

        razorpayOrderId:
          registration.razorpayOrderId,
      },

      razorpay: {

        keyId:
          process.env.RAZORPAY_KEY_ID,

        orderId:
          razorpayOrder.id,

        amount:
          razorpayOrder.amount,

        currency:
          razorpayOrder.currency,
      },
    });

  } catch (error) {

    console.error(
      "CREATE REGISTRATION ERROR:",
      error
    );

    if (
      error?.code === 11000
    ) {
      return response.status(409).json({
        message:
          "You already have a registration for this competition.",
      });
    }

    return next(error);
  }
};


/*
 * ==========================================
 * VERIFY RAZORPAY PAYMENT
 * ==========================================
 */

export const verifyPayment = async (
  request,
  response,
  next
) => {

  try {

    const {
      registrationId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = request.body;


    /*
     * ------------------------------------------
     * VALIDATION
     * ------------------------------------------
     */

    if (
      !registrationId ||
      !mongoose.Types.ObjectId.isValid(
        registrationId
      )
    ) {
      return response.status(400).json({
        message:
          "Invalid registration ID.",
      });
    }


    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return response.status(400).json({
        message:
          "Incomplete Razorpay payment details.",
      });
    }


    /*
     * ------------------------------------------
     * FIND REGISTRATION
     * ------------------------------------------
     */

    const registration =
      await Registration.findOne({
        _id:
          registrationId,

        student:
          request.user._id,
      });


    if (!registration) {
      return response.status(404).json({
        message:
          "Registration not found.",
      });
    }



    

    /*
     * ------------------------------------------
     * ALREADY PAID
     * ------------------------------------------
     */

    if (
      registration.paymentStatus ===
      "paid"
    ) {

      return response.status(200).json({

        message:
          "Payment has already been verified.",

        registration,
      });
    }


    /*
     * ------------------------------------------
     * CHECK ORDER ID
     * ------------------------------------------
     */

    if (
      registration.razorpayOrderId !==
      razorpay_order_id
    ) {

      return response.status(400).json({
        message:
          "Razorpay order ID does not match.",
      });
    }


    /*
     * ------------------------------------------
     * VERIFY RAZORPAY SIGNATURE
     * ------------------------------------------
     */

    const generatedSignature =
      crypto
        .createHmac(
          "sha256",
          process.env.RAZORPAY_KEY_SECRET
        )
        .update(
          `${razorpay_order_id}|${razorpay_payment_id}`
        )
        .digest("hex");


    if (
      generatedSignature !==
      razorpay_signature
    ) {

      return response.status(400).json({
        message:
          "Payment verification failed.",
      });
    }


    /*
     * ------------------------------------------
     * FIND COMPETITION
     * ------------------------------------------
     */

    const competition =
      await Competition.findById(
        registration.competition
      );


    if (!competition) {
      return response.status(404).json({
        message:
          "Competition not found.",
      });
    }


    /*
     * ------------------------------------------
     * MARK PAYMENT AS PAID
     * ------------------------------------------
     */

    registration.razorpayPaymentId =
      razorpay_payment_id;

    registration.razorpaySignature =
      razorpay_signature;

    registration.paymentStatus =
      "paid";

    registration.confirmationStatus =
      "confirmed";


    /*
     * ------------------------------------------
     * GENERATE REGISTRATION ID
     * ------------------------------------------
     */

    if (
      !registration.registrationId
    ) {

      registration.registrationId =
  await generateRegistrationId(
    competition,
    registration.class
  );
    }


    /*
     * ------------------------------------------
     * FINAL REGISTRATION DATE
     * ------------------------------------------
     */

    registration.registeredAt =
      new Date();


    await registration.save();


    /*
     * ------------------------------------------
     * SUCCESS
     * ------------------------------------------
     */

    return response.status(200).json({

      message:
        "Payment verified successfully. Registration completed.",

      registration,
    });

  } catch (error) {

    console.error(
      "VERIFY PAYMENT ERROR:",
      error
    );

    return next(error);
  }
};


/*
 * ==========================================
 * GET MY REGISTRATIONS
 * ==========================================
 */

export const getMyRegistrations =
  async (
    request,
    response,
    next
  ) => {

    try {

      const registrations =
        await Registration.find({
          student: request.user._id,
          $or: [
            { paymentStatus: "paid" },
            { confirmationStatus: "confirmed" },
          ],
        })
          .populate(
            "competition",
            "name tagline description examDate mode registrationFee registrationCode status"
          )
          .sort({
            registeredAt: -1,
            createdAt: -1,
          });


      return response.status(200).json({

        registrations: registrations.map(toStudentRegistration),

      });

    } catch (error) {

      console.error(
        "GET MY REGISTRATIONS ERROR:",
        error
      );

      return next(error);
    }
  };


/*
 * ==========================================
 * GET SINGLE MY REGISTRATION
 * ==========================================
 */

export const getMyRegistration =
  async (
    request,
    response,
    next
  ) => {

    try {

      const {
        id
      } = request.params;


      /*
       * Validate ID
       */

      if (
        !mongoose.Types.ObjectId.isValid(
          id
        )
      ) {

        return response.status(400).json({
          message:
            "Invalid registration ID.",
        });
      }


      /*
       * Find only paid registration
       */

      const registration =
        await Registration.findOne({

          _id:
            id,

          student:
            request.user._id,

          $or: [
            { paymentStatus: "paid" },
            { confirmationStatus: "confirmed" },
          ],

        }).populate(
          "competition",
          "name tagline description examDate mode registrationFee registrationCode status"
        );


      if (!registration) {

        return response.status(404).json({
          message:
            "Registration not found.",
        });
      }


      return response.status(200).json({

        registration: toStudentRegistration(registration),

      });

    } catch (error) {

      console.error(
        "GET MY REGISTRATION ERROR:",
        error
      );

      return next(error);
    }
  };

  /*
 * ==========================================
 * GET ALL COMPETITION REGISTRATIONS
 * ==========================================
 *
 * ADMIN + SUPERADMIN ONLY
 *
 * Returns every registration so authorized staff can follow up on pending,
 * failed, refunded, online, and manual registrations.
 */
export const getAllRegistrations = async (
  request,
  response,
  next
) => {
  try {
    const registrations = await Registration.find({})
      .populate(
        "competition",
        "name tagline examDate mode registrationFee registrationCode status"
      )
      .populate(
        "student",
        "name mobileNumber class medium schoolOrCoaching role"
      )
      .sort({
        registeredAt: -1,
        createdAt: -1,
      });

    const responseRegistrations = registrations.map((registration) => ({
      _id: registration._id,
      registrationId: registration.registrationId,
      name: registration.name,
      mobileNumber: registration.mobileNumber,
      class: registration.class,
      medium: registration.medium,
      schoolOrCoaching: registration.schoolOrCoaching,
      parentName: registration.parentName,
      parentMobileNumber: registration.parentMobileNumber,
      paymentStatus: registration.paymentStatus,
      paymentAmount: registration.paymentAmount,
      razorpayOrderId: registration.razorpayOrderId,
      razorpayPaymentId: registration.razorpayPaymentId,
      registeredAt: registration.registeredAt,
      createdAt: registration.createdAt,
      registrationMethod: registration.registrationMethod || "online",
      confirmationStatus:
        registration.confirmationStatus ||
        (registration.paymentStatus === "paid" ? "confirmed" : "pending"),
      student: registration.student,
      competition: registration.competition,
    }));

    return response.status(200).json({
      registrations: responseRegistrations,
      count: registrations.length,
    });
  } catch (error) {
    console.error(
      "GET ALL REGISTRATIONS ERROR:",
      error
    );

    return next(error);
  }
};

export const createManualRegistration = async (request, response, next) => {
  try {
    const {
      name,
      mobileNumber,
      class: studentClass,
      stream,
      medium,
      schoolOrCoaching,
      competitionId,
      parentName,
      parentMobileNumber,
      paymentStatus,
    } = request.body;

    const normalizedName = capitalizeName(name);
    const normalizedMobile = String(mobileNumber || "").trim();
    const normalizedClass = String(studentClass || "").trim();
    const normalizedStream = String(stream || "").trim();
    const normalizedSchool = String(schoolOrCoaching || "").trim();
    const normalizedParentName = capitalizeName(parentName);
    const normalizedParentMobile = String(parentMobileNumber || "").trim();
    const validClasses = ["5", "6", "7", "8", "9", "10", "11", "12"];

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return response.status(400).json({ message: "Student name must be between 2 and 80 characters." });
    }
    if (!/^[6-9]\d{9}$/.test(normalizedMobile)) {
      return response.status(400).json({ message: "Enter a valid 10-digit student mobile number." });
    }
    if (!validClasses.includes(normalizedClass)) {
      return response.status(400).json({ message: "Class must be between 5 and 12." });
    }
    if (!mongoose.Types.ObjectId.isValid(competitionId)) {
      return response.status(400).json({ message: "A valid competition is required." });
    }
    if (!normalizedSchool || normalizedSchool.length > 150) {
      return response.status(400).json({ message: "School or coaching name is required and must not exceed 150 characters." });
    }
    if (!["Hindi", "English"].includes(medium)) {
      return response.status(400).json({ message: "Medium must be Hindi or English." });
    }
    if (["11", "12"].includes(normalizedClass) && !["Mathematics", "Biology"].includes(normalizedStream)) {
      return response.status(400).json({ message: "Select Mathematics or Biology for Class 11 or 12." });
    }
    if (!["11", "12"].includes(normalizedClass) && normalizedStream) {
      return response.status(400).json({ message: "Stream is only applicable to Classes 11 and 12." });
    }
    if (!normalizedParentName || !/^[6-9]\d{9}$/.test(normalizedParentMobile)) {
      return response.status(400).json({ message: "A parent name and valid 10-digit parent mobile number are required." });
    }
    if (!["fee_waived", "paid_offline"].includes(paymentStatus)) {
      return response.status(400).json({ message: "Payment status must be Fee Waived or Paid Offline." });
    }

    const competition = await Competition.findById(competitionId);
    if (!competition) {
      return response.status(404).json({ message: "Competition not found." });
    }
    if (!competition.eligibleClasses.map(String).includes(normalizedClass)) {
      return response.status(403).json({ message: "The selected class is not eligible for this competition." });
    }

    let student = await User.findOne({ mobileNumber: normalizedMobile });
    if (student && student.role !== "student") {
      return response.status(409).json({ message: "This mobile number belongs to an administrator account." });
    }
    if (student && String(student.class) !== normalizedClass) {
      return response.status(409).json({ message: "This mobile number already belongs to a student in a different class." });
    }

    if (!student) {
      const temporaryPassword = crypto.randomBytes(32).toString("base64url");
      student = await User.create({
        name: normalizedName,
        class: normalizedClass,
        stream: ["11", "12"].includes(normalizedClass) ? normalizedStream : undefined,
        mobileNumber: normalizedMobile,
        password: temporaryPassword,
        medium,
        schoolOrCoaching: normalizedSchool,
        role: "student",
      });
    }

    const existingRegistration = await Registration.findOne({
      student: student._id,
      competition: competition._id,
    });
    if (existingRegistration) {
      return response.status(409).json({ message: "This student is already registered for the selected competition." });
    }

    const registrationId = await generateRegistrationId(competition, normalizedClass);
    const registration = await Registration.create({
      registrationId,
      student: student._id,
      competition: competition._id,
      name: normalizedName,
      mobileNumber: normalizedMobile,
      class: normalizedClass,
      medium,
      schoolOrCoaching: normalizedSchool,
      parentName: normalizedParentName,
      parentMobileNumber: normalizedParentMobile,
      paymentStatus,
      paymentAmount: paymentStatus === "fee_waived" ? 0 : Number(competition.registrationFee || 0),
      registrationMethod: "manual",
      confirmationStatus: "confirmed",
      manualRegisteredBy: request.user._id,
      registeredAt: new Date(),
    });

    const populatedRegistration = await registration.populate([
      { path: "student", select: "name mobileNumber class medium schoolOrCoaching role" },
      { path: "competition", select: "name examDate mode" },
    ]);

    return response.status(201).json({
      message: "Student registration confirmed successfully.",
      registration: populatedRegistration,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "A duplicate student registration or registration ID was detected. Please try again." });
    }
    return next(error);
  }
};

export const updateRegistration = async (request, response, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(request.params.registrationId)) {
      return response.status(400).json({ message: "Invalid registration." });
    }

    const registration = await Registration.findById(request.params.registrationId);
    if (!registration) return response.status(404).json({ message: "Registration not found." });

    const validated = validateEditableRegistration(request.body || {});
    if (validated.error) return response.status(400).json({ message: validated.error });

    const changes = Object.fromEntries(
      Object.entries(validated.values)
        .filter(([field, value]) => String(registration[field] ?? "") !== String(value))
        .map(([field, value]) => [field, { from: registration[field], to: value }])
    );

    if (Object.keys(changes).length === 0) {
      return response.status(200).json({ message: "No registration changes were required.", registration });
    }

    Object.assign(registration, validated.values);
    registration.editHistory.push({ editedBy: request.user._id, changes });
    await registration.save();

    const populatedRegistration = await registration.populate([
      { path: "student", select: "name mobileNumber class medium schoolOrCoaching role" },
      { path: "competition", select: "name examDate mode" },
    ]);
    return response.status(200).json({ message: "Registration details updated successfully.", registration: populatedRegistration });
  } catch (error) {
    return next(error);
  }
};
