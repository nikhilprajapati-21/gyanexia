import express from "express";
import crypto from "crypto";
import { buildPdf } from "../controllers/admitCardController.js";

const router = express.Router();

router.get("/sample", async (request, response) => {
  if (process.env.PDF_PREVIEW_MODE !== "true" || request.get("X-Preview-Secret") !== process.env.PDF_PREVIEW_SECRET) {
    return response.status(404).json({ message: "Route not found." });
  }
  try {
    const registration = { registrationId: "2608014", name: "आरव कुमार / Aarav Kumar", parentName: "राजेश कुमार / Rajesh Kumar", class: "8", medium: "English", schoolOrCoaching: "Gyanexia Learning Centre, Hardoi", competition: { _id: "preview" } };
    const settings = { reportingStart: "10:00 AM", reportingEnd: "10:30 AM", examStart: "11:00 AM", examEnd: "12:00 PM", duration: "60 Minutes", maximumMarks: 100, totalQuestions: 40, examMode: "Offline – OMR Based", examinationCentre: "संविलियन विद्यालय, डेलपंडरवा (Delpandarwa), Hardoi, Uttar Pradesh – 241407", instructions: [] };
    const pdf = await buildPdf(registration, settings, { verificationToken: crypto.randomBytes(32).toString("base64url") });
    response.set({ "Content-Type": "application/pdf", "Content-Disposition": "inline; filename=Gyanexia_Admit_Card_2608014.pdf", "Cache-Control": "no-store" });
    return response.send(pdf);
  } catch { return response.status(503).json({ message: "Preview PDF is temporarily unavailable." }); }
});

export default router;
