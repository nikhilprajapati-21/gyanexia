import Registration from "../models/Registration.js";
import RegistrationCounter from "../models/RegistrationCounter.js";

/*
 * FORMAT: YY + two-digit class + sequential serial.
 * Example: 2608001 is the first Class 8 registration in 2026.
 *
 * The format does not include the competition ID, so the atomic counter is
 * shared by year + class across online and manual registrations.
 */
const generateRegistrationId = async (competition, studentClass) => {
  if (!competition?._id) {
    throw new Error("Competition is required to generate registration ID.");
  }

  const year = String(new Date().getFullYear()).slice(-2);
  const classNumber = String(studentClass ?? "").trim();
  const validClasses = ["5", "6", "7", "8", "9", "10", "11", "12"];

  if (!validClasses.includes(classNumber)) {
    throw new Error("Invalid student class for registration ID.");
  }

  const formattedClass = classNumber.padStart(2, "0");
  const counterKey = `registration:${year}:class:${classNumber}`;

  // The loop also skips any historical ID that predates the counter document.
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const counter = await RegistrationCounter.findOneAndUpdate(
      { key: counterKey },
      { $inc: { sequence: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (counter.sequence > 999) {
      throw new Error(
        `Registration ID capacity reached for Class ${classNumber} in ${year}.`
      );
    }

    const serialNumber = String(counter.sequence).padStart(3, "0");
    const registrationId = `${year}${formattedClass}${serialNumber}`;
    const existingRegistration = await Registration.exists({ registrationId });

    if (!existingRegistration) {
      return registrationId;
    }
  }

  throw new Error("Unable to reserve a unique registration ID.");
};

export default generateRegistrationId;
