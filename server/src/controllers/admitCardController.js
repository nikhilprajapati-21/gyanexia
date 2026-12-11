import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken";
import QRCode from "qrcode";
import { renderAdmitCardPdf } from "../utils/htmlAdmitCardPdf.js";

import AdmitCard from "../models/AdmitCard.js";
import AdmitCardSettings from "../models/AdmitCardSettings.js";
import Registration from "../models/Registration.js";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const asset = (name) => path.join(moduleDirectory, "..", "assets", name);
const publicFailure = "Registration details could not be verified. Please check your registration number and mobile number.";
const DEFAULT_RELEASE_AT = new Date("2026-12-11T09:30:00.000Z");

// Public registrations created before the current form existed can contain
// harmless formatting such as "+91" or spaces. Compare mobile numbers in a
// single canonical form without changing what is stored in MongoDB.
const normalizeMobileNumber = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
};

const validMobileNumber = (value) => /^[6-9]\d{9}$/.test(normalizeMobileNumber(value));

export const eligibleRegistration = (registration) =>
  Boolean(registration?.registrationId) &&
  !["failed", "refunded", "cancelled"].includes(registration.paymentStatus) &&
  (registration.paymentStatus === "paid" || registration.confirmationStatus === "confirmed");

const settingsFor = async (competition) => AdmitCardSettings.findOne({ competition: competition._id });

const releaseOpen = (settings) => Boolean(settings?.enabled && Date.now() >= new Date(settings.releaseAt).getTime());
const rendererBusy = (error) => error?.code === "PDF_RENDERER_BUSY";
const renderRetryResponse = (response) => response
  .set("Retry-After", "5")
  .status(503)
  .json({ message: "Admit card generation is temporarily busy. Please try again in a moment." });

const instructions = [
  "1. Students must bring a printed copy of their admit card to the examination centre. / विद्यार्थी परीक्षा केंद्र पर अपने प्रवेश पत्र की प्रिंटेड प्रति अवश्य लेकर आएँ।",
  "2. Reach the examination centre between 10:00 AM and 10:30 AM. / विद्यार्थी सुबह 10:00 बजे से 10:30 बजे के बीच परीक्षा केंद्र पर अवश्य पहुँचें।",
  "3. Bring Aadhaar Card or another valid identity proof. / पहचान सत्यापन हेतु आधार कार्ड अथवा कोई अन्य वैध पहचान पत्र लाएँ।",
  "4. Bring a blue or black ballpoint pen for the OMR sheet. / OMR शीट के लिए नीला अथवा काला बॉल पेन लाएँ।",
  "5. Rough sheets will be provided at the centre. / रफ कार्य के लिए रफ शीट परीक्षा केंद्र पर उपलब्ध होगी।",
  "6. Carefully fill the registration number and required details on the OMR sheet. / OMR शीट पर रजिस्ट्रेशन नंबर एवं आवश्यक विवरण सावधानी से भरें।",
  "7. Completely darken only one appropriate option for each question. / प्रत्येक प्रश्न के लिए केवल एक उचित विकल्प के गोले को पूरी तरह भरें।",
  "8. Mobile phones, calculators, smartwatches and electronic devices are not permitted. / मोबाइल फोन, कैलकुलेटर, स्मार्टवॉच एवं इलेक्ट्रॉनिक उपकरणों की अनुमति नहीं है।",
  "9. Unfair means, cheating or misconduct can result in disqualification. / नकल, अनुचित साधनों अथवा अनुशासनहीनता पर परीक्षा से बाहर किया जा सकता है।",
  "10. Parents or guardians are responsible for bringing students and taking them back. / विद्यार्थी को लाने और वापस ले जाने की जिम्मेदारी अभिभावक की होगी।",
  "11. Maintain discipline and follow invigilator instructions. / अनुशासन बनाए रखें तथा परीक्षा निरीक्षक के निर्देशों का पालन करें।",
];

const getRegistration = async (registrationId) => Registration.findOne({ registrationId })
  .populate("competition", "name examDate")
  .populate("student", "name class medium schoolOrCoaching");

const getOrCreateCard = async (registration) => AdmitCard.findOneAndUpdate(
  { registration: registration._id },
  {
    $setOnInsert: {
      competition: registration.competition._id || registration.competition,
      verificationToken: crypto.randomBytes(32).toString("base64url"),
    },
  },
  { upsert: true, new: true, setDefaultsOnInsert: true }
).select("+verificationToken");

const downloadToken = (registrationId) => jwt.sign(
  { scope: "admit-card-download", registrationId },
  process.env.JWT_SECRET,
  { expiresIn: "10m" }
);

const drawLabel = (doc, label, value, x, y, width) => {
  doc.fontSize(7).fillColor("#4c3a81").text(label, x, y, { width });
  doc.fontSize(9).fillColor("#152852").text(value || "-", x, y + 10, { width });
};

export const buildPdf = async (registration, settings, card) => {
  const webUrl = (process.env.PUBLIC_WEB_URL || process.env.CLIENT_ORIGIN || "https://www.gyanexia.in").replace(/\/$/, "");
  const qrDataUri = await QRCode.toDataURL(`${webUrl}/verify-admit-card/${card.verificationToken}`, { errorCorrectionLevel: "M", margin: 2, width: 200 });
  return renderAdmitCardPdf(registration, settings, { ...card, qrDataUri });
};

const findVerifiedRegistration = async (registrationId, mobileNumber) => {
  if (!/^\d{7}$/.test(String(registrationId || "")) || !validMobileNumber(mobileNumber)) return null;
  const registration = await getRegistration(String(registrationId));
  if (!registration || !eligibleRegistration(registration)) return null;
  const normalizedMobile = normalizeMobileNumber(mobileNumber);
  const registeredMobiles = [registration.mobileNumber, registration.parentMobileNumber]
    .map(normalizeMobileNumber);
  if (!registeredMobiles.includes(normalizedMobile)) return null;
  const settings = await settingsFor(registration.competition);
  return settings ? { registration, settings } : null;
};

export const publicAvailability = async (_request, response, next) => {
  try {
    const settings = await AdmitCardSettings.findOne({ enabled: true }).sort({ releaseAt: 1 });
    return response.status(200).json({
      available: releaseOpen(settings),
      enabled: Boolean(settings?.enabled),
      releaseAt: settings?.releaseAt || DEFAULT_RELEASE_AT,
      serverTime: new Date().toISOString(),
    });
  } catch (error) { return next(error); }
};

export const verifyPublicRegistration = async (request, response, next) => {
  try {
    const found = await findVerifiedRegistration(request.body?.registrationId, request.body?.mobileNumber);
    if (!found || !releaseOpen(found.settings)) return response.status(404).json({ message: publicFailure });
    return response.status(200).json({ downloadToken: downloadToken(found.registration._id.toString()) });
  } catch (error) { return next(error); }
};

export const downloadPublicAdmitCard = async (request, response, next) => {
  try {
    const decoded = jwt.verify(request.params.token, process.env.JWT_SECRET);
    if (decoded.scope !== "admit-card-download") throw new Error("Invalid token scope.");
    const registration = await Registration.findById(decoded.registrationId).populate("competition", "name examDate").populate("student", "name class medium schoolOrCoaching");
    const settings = registration ? await settingsFor(registration.competition) : null;
    if (!registration || !settings || !eligibleRegistration(registration) || !releaseOpen(settings)) return response.status(404).json({ message: publicFailure });
    const card = await getOrCreateCard(registration);
    const pdf = await buildPdf(registration, settings, card);
    await AdmitCard.updateOne({ _id: card._id }, { $set: { firstDownloadedAt: card.firstDownloadedAt || new Date(), lastDownloadedAt: new Date() }, $inc: { downloadCount: 1 } });
    response.set({ "Content-Type": "application/pdf", "Content-Disposition": `inline; filename=Gyanexia_Admit_Card_${registration.registrationId}.pdf`, "Cache-Control": "private, no-store, max-age=0" });
    return response.status(200).send(pdf);
  } catch (error) {
    if (rendererBusy(error)) return renderRetryResponse(response);
    return response.status(404).json({ message: publicFailure });
  }
};

export const getMyAdmitCards = async (request, response, next) => {
  try {
    const registrations = await Registration.find({ student: request.user._id })
      .populate("competition", "name examDate")
      .sort({ createdAt: -1 });

    const cards = await Promise.all(registrations.map(async (registration) => {
      const settings = await settingsFor(registration.competition);
      const eligible = eligibleRegistration(registration);
      return {
        registrationId: registration.registrationId,
        name: registration.name,
        class: registration.class,
        competition: registration.competition ? {
          name: registration.competition.name,
          examDate: registration.competition.examDate,
        } : null,
        eligible,
        available: Boolean(eligible && releaseOpen(settings)),
        enabled: Boolean(settings?.enabled),
        releaseAt: settings?.releaseAt || DEFAULT_RELEASE_AT,
      };
    }));

    return response.status(200).json({ cards, serverTime: new Date().toISOString() });
  } catch (error) {
    return next(error);
  }
};

export const downloadMyAdmitCard = async (request, response, next) => {
  try {
    if (!/^\d{7}$/.test(String(request.params.registrationId || ""))) {
      return response.status(404).json({ message: "Admit card is currently unavailable." });
    }

    const registration = await Registration.findOne({
      registrationId: request.params.registrationId,
      student: request.user._id,
    })
      .populate("competition", "name examDate")
      .populate("student", "name class medium schoolOrCoaching");
    const settings = registration ? await settingsFor(registration.competition) : null;

    if (!registration || !settings || !eligibleRegistration(registration) || !releaseOpen(settings)) {
      return response.status(404).json({ message: "Admit card is currently unavailable." });
    }

    const card = await getOrCreateCard(registration);
    const pdf = await buildPdf(registration, settings, card);
    await AdmitCard.updateOne(
      { _id: card._id },
      {
        $set: { firstDownloadedAt: card.firstDownloadedAt || new Date(), lastDownloadedAt: new Date() },
        $inc: { downloadCount: 1 },
      }
    );
    response.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename=Gyanexia_Admit_Card_${registration.registrationId}.pdf`,
      "Cache-Control": "private, no-store, max-age=0",
    });
    return response.status(200).send(pdf);
  } catch (error) {
    return next(error);
  }
};

export const verifyQrToken = async (request, response, next) => {
  try {
    const card = await AdmitCard.findOne({ verificationToken: request.params.token }).populate({ path: "registration", populate: [{ path: "competition", select: "name examDate" }, { path: "student", select: "name class medium schoolOrCoaching" }] });
    const registration = card?.registration;
    const settings = registration ? await settingsFor(registration.competition) : null;
    const valid = Boolean(card && registration && settings && eligibleRegistration(registration));
    const authorised = ["admin", "superadmin"].includes(request.user?.role);
    return response.status(200).json({ valid, ...(valid && authorised ? { registration: { name: registration.name, registrationId: registration.registrationId, parentName: registration.parentName, class: registration.class, medium: registration.medium, schoolOrCoaching: registration.schoolOrCoaching, competitionName: registration.competition.name, examDate: "13 December 2026", examinationCentre: settings.examinationCentre } } : {}) });
  } catch (error) {
    return next(error);
  }
};

export const getSettings = async (request, response, next) => { try { return response.status(200).json({ settings: await AdmitCardSettings.find({}).populate("competition", "name") }); } catch (error) { return next(error); } };

export const upsertSettings = async (request, response, next) => {
  try {
    const { competitionId, releaseAt, ...values } = request.body;
    if (!competitionId) return response.status(400).json({ message: "Competition is required." });

    const update = {
      $set: values,
      $setOnInsert: {
        competition: competitionId,
        examinationCentre: "संविलियन विद्यालय, डेलपंडरवा (Delpandarwa), Hardoi, Uttar Pradesh – 241407",
      },
    };

    if (releaseAt === undefined) {
      update.$setOnInsert.releaseAt = DEFAULT_RELEASE_AT;
    } else {
      update.$set.releaseAt = releaseAt;
    }

    const settings = await AdmitCardSettings.findOneAndUpdate(
      { competition: competitionId },
      update,
      { new: true, upsert: true, runValidators: true }
    );
    return response.status(200).json({ settings });
  } catch (error) { return next(error); }
};

export const adminPreview = async (request, response, next) => {
  try {
    const registration = await getRegistration(request.params.registrationId);
    const settings = registration ? await settingsFor(registration.competition) : null;
    if (!registration || !settings || !eligibleRegistration(registration)) return response.status(404).json({ message: "Eligible registration not found." });
    const card = await getOrCreateCard(registration);
    const pdf = await buildPdf(registration, settings, card);
    response.set({ "Content-Type": "application/pdf", "Content-Disposition": `inline; filename=Gyanexia_Admit_Card_${registration.registrationId}.pdf`, "Cache-Control": "private, no-store" });
    return response.status(200).send(pdf);
  } catch (error) {
    if (rendererBusy(error)) return renderRetryResponse(response);
    return next(error);
  }
};

export const syntheticAdminPreview = async (_request, response, next) => {
  try {
    const webUrl = (process.env.PUBLIC_WEB_URL || "https://www.gyanexia.in").replace(/\/$/, "");
    const qrDataUri = await QRCode.toDataURL(`${webUrl}/verify-admit-card/preview-only`, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 200,
    });
    const pdf = await renderAdmitCardPdf(
      {
        name: "Sample Student / नमूना विद्यार्थी",
        registrationId: "2608014",
        parentName: "Sample Guardian / नमूना अभिभावक",
        class: "08",
        medium: "Hindi / हिंदी",
        schoolOrCoaching: "Gyanexia Sample School / ज्ञानएक्सिया नमूना विद्यालय",
      },
      { examinationCentre: "संविलियन विद्यालय, डेलपंडरवा (Delpandarwa), Hardoi, Uttar Pradesh – 241407" },
      { qrDataUri }
    );
    response.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": "inline; filename=Gyanexia_Admit_Card_Sample.pdf",
      "Cache-Control": "private, no-store",
    });
    return response.status(200).send(pdf);
  } catch (error) {
    if (rendererBusy(error)) return renderRetryResponse(response);
    return next(error);
  }
};
