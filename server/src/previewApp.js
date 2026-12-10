import express from "express";
import crypto from "crypto";
import QRCode from "qrcode";
import { renderAdmitCardPdf } from "./utils/htmlAdmitCardPdf.js";

const app = express();
app.get("/api/health", (_request, response) => response.status(200).json({ status: "ok", mode: "pdf-preview" }));
app.get("/api/pdf-preview/sample", async (request, response) => {
  if (request.get("X-Preview-Secret") !== process.env.PDF_PREVIEW_SECRET) return response.status(404).json({ message: "Route not found." });
  console.log(JSON.stringify({ component: "pdf-preview", stage: "authenticated-request", rssMb: Math.round(process.memoryUsage().rss / 1048576) }));
  try {
    const token = crypto.randomBytes(32).toString("base64url");
    const origin = (process.env.PUBLIC_WEB_URL || "http://localhost").replace(/\/$/, "");
    const qrDataUri = await QRCode.toDataURL(`${origin}/verify-admit-card/${token}`, { errorCorrectionLevel: "M", margin: 2, width: 200 });
    const registration = { registrationId: "2608014", name: "आरव कुमार / Aarav Kumar", parentName: "राजेश कुमार / Rajesh Kumar", class: "8", medium: "English", schoolOrCoaching: "Gyanexia Learning Centre, Hardoi" };
    const settings = { reportingStart: "10:00 AM", reportingEnd: "10:30 AM", examStart: "11:00 AM", examEnd: "12:00 PM", duration: "60 Minutes", maximumMarks: 100, totalQuestions: 40, examMode: "Offline – OMR Based", examinationCentre: "संविलियन विद्यालय, डेलपंडरवा (Delpandarwa), Hardoi, Uttar Pradesh – 241407", instructions: [] };
    const pdf = await renderAdmitCardPdf(registration, settings, { verificationToken: token, qrDataUri });
    response.set({ "Content-Type": "application/pdf", "Content-Disposition": "inline; filename=Gyanexia_Admit_Card_2608014.pdf", "Cache-Control": "no-store" });
    return response.send(pdf);
  } catch (error) {
    if (error?.code === "PDF_RENDERER_BUSY") {
      console.log(JSON.stringify({ component: "pdf-preview", stage: "renderer-busy", rssMb: Math.round(process.memoryUsage().rss / 1048576) }));
      return response.set("Retry-After", "5").status(503).json({ message: "Preview PDF generation is temporarily busy. Please try again in a moment." });
    }
    console.error(JSON.stringify({ component: "pdf-preview", stage: "request-failure", error: String(error?.message || "unknown").slice(0, 300), stack: String(error?.stack || "").split("\n").slice(0, 3).join(" | ").slice(0, 700), rssMb: Math.round(process.memoryUsage().rss / 1048576) }));
    return response.set("Retry-After", "5").status(503).json({ message: "Preview PDF generation is temporarily unavailable. Please try again in a moment." });
  }
});
app.use((_request, response) => response.status(404).json({ message: "Route not found." }));
export default app;
