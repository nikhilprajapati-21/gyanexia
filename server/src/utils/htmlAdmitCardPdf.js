import fs from "fs/promises";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

let activeRenders = 0;
const log = (stage, data = {}) => console.log(JSON.stringify({ component: "admit-pdf", stage, rssMb: Math.round(process.memoryUsage().rss / 1048576), ...data }));

const directory = path.dirname(fileURLToPath(import.meta.url));
const asset = (name) => path.join(directory, "..", "assets", name);
const founderSignaturePath = () => process.env.FOUNDER_SIGNATURE_PATH || path.join(directory, "..", ".private", "founder-signature.png");
const dataUri = async (file, mime, explicitPath) => `data:${mime};base64,${(await fs.readFile(explicitPath || asset(file))).toString("base64")}`;
const escape = (value) => String(value || "-").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

const english = ["Bring a printed admit card.","Report between 10:00 AM and 10:30 AM.","Bring Aadhaar Card or another valid identity proof.","Bring a blue or black ballpoint pen.","Rough sheets will be provided.","Fill the registration number and OMR details carefully.","Completely darken only one option per question.","Electronic devices are prohibited.","Cheating or unfair means may result in disqualification.","Parents/guardians are responsible for bringing students and taking them back.","Maintain discipline and follow invigilator instructions."];
const hindi = ["प्रवेश पत्र की प्रिंटेड प्रति लेकर आएँ।","सुबह 10:00 से 10:30 बजे के बीच पहुँचें।","आधार अथवा अन्य वैध पहचान पत्र लाएँ।","नीला या काला बॉल पेन लेकर आएँ।","रफ शीट उपलब्ध कराई जाएगी।","रजिस्ट्रेशन नंबर व OMR विवरण ध्यान से भरें।","हर प्रश्न में केवल एक विकल्प पूरा भरें।","इलेक्ट्रॉनिक उपकरण प्रतिबंधित हैं।","नकल या अनुचित साधन पर अयोग्य घोषित किया जा सकता है।","विद्यार्थी को लाने व वापस ले जाने की जिम्मेदारी अभिभावक की है।","अनुशासन रखें और निरीक्षक के निर्देश मानें।"];

export const renderAdmitCardPdf = async (registration, settings, card) => {
  if (activeRenders >= 1) {
    const error = new Error("PDF renderer is busy.");
    error.code = "PDF_RENDERER_BUSY";
    throw error;
  }
  activeRenders += 1;
  let browser;
  let signature;
  let logo;
  let latin;
  let devanagari;
  let qr;

  try {
    const signaturePath = founderSignaturePath();
    const signatureBase64Path = process.env.FOUNDER_SIGNATURE_BASE64_PATH;
  if (signatureBase64Path) {
    const encoded = (await fs.readFile(signatureBase64Path, "utf8")).replace(/\s/g, "");
    if (!/^[A-Za-z0-9+/=]+$/.test(encoded)) throw new Error("Founder signature secret is invalid.");
    signature = `data:image/png;base64,${encoded}`; log("signature-loaded", { source: "base64-secret-file" });
  } else {
    try { await fs.access(signaturePath); } catch { throw new Error("Founder signature asset is not configured."); }
    signature = await dataUri("", "image/png", signaturePath); log("signature-loaded", { source: "private-file" });
  }
    [logo, latin, devanagari, qr] = await Promise.all([
      dataUri("gyanexia-logo.png", "image/png"), dataUri("NotoSans-Regular.ttf", "font/ttf"), dataUri("NotoSansDevanagari-Regular.ttf", "font/ttf"), card.qrDataUri,
    ]);
  } catch (error) {
    activeRenders -= 1;
    log("preflight-failure", { error: error?.code || "renderer preflight failed", activeRenders });
    throw error;
  }

  const qrcode = qr || "";
  log("request-start", { activeRenders });
  const rows = english.map((item, index) => `<div class="inst"><b>${index + 1}.</b> ${item}</div>`).join("");
  const hindiRows = hindi.map((item, index) => `<div class="inst hindi"><b>${index + 1}.</b> ${item}</div>`).join("");
  const html = `<!doctype html><html><head><style>@font-face{font-family:Noto;src:url(${latin})}@font-face{font-family:NotoDev;src:url(${devanagari})}*{box-sizing:border-box}body{margin:0;font-family:Noto,NotoDev,sans-serif;color:#14264d}.page{width:210mm;height:297mm;padding:8mm;position:relative;background:#fff}.watermark{position:absolute;top:135mm;left:28mm;color:#7654d8;opacity:.05;font-size:46pt;font-weight:bold;transform:rotate(-35deg)}.header{height:28mm;display:grid;grid-template-columns:28mm 1fr 29mm;align-items:center;border-bottom:1.2px solid #7654d8}.logo{max-width:25mm;max-height:25mm}.title{text-align:center}.title h1{font-size:16pt;margin:0}.title h2{font:10pt NotoDev;margin:1mm 0;color:#7654d8}.title p{font-size:7.5pt;margin:0}.qr{width:27mm;height:27mm}.label{font:6.7pt NotoDev;color:#584487}.value{font:8.5pt NotoDev;font-weight:bold;margin-top:1px}.section{border:1px solid #7654d8;border-radius:2mm;margin-top:3mm;padding:2.5mm;position:relative}.section h3{margin:0 0 2mm;font:8.5pt NotoDev;color:#7654d8}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm 4mm}.student{grid-template-columns:repeat(2,1fr)}.full{grid-column:1/-1}.centre{background:#f7f5ff;padding:1.5mm;border-radius:1mm}.instructions{height:96mm;display:grid;grid-template-columns:1fr 1fr;gap:5mm}.inst{font-size:7.35pt;line-height:1.25;margin-bottom:1.55mm}.hindi{font-family:NotoDev;font-size:7.6pt}.signatures{height:31mm;display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;align-items:end}.sign{border-top:1px solid #555;text-align:center;font:6.5pt NotoDev;padding-top:1mm;height:12mm}.signature-image{display:block;height:14mm;max-width:30mm;object-fit:contain;margin:-15mm auto 2mm}.footer{text-align:center;color:#7654d8;font:7.5pt NotoDev;margin-top:2.5mm}</style></head><body><div class="page"><div class="watermark">GYANEXIA</div><header class="header"><img class="logo" src="${logo}"><div class="title"><h1>GYANEXIA TALENT HUNT - 2026</h1><h2>ADMIT CARD / प्रवेश पत्र</h2><p>Organised by Gyanexia</p></div><img class="qr" src="${qrcode}"></header><section class="section"><h3>STUDENT DETAILS / विद्यार्थी विवरण</h3><div class="grid student"><div><div class="label">Student Name / विद्यार्थी का नाम</div><div class="value">${escape(registration.name)}</div></div><div><div class="label">Registration Number / रजिस्ट्रेशन नंबर</div><div class="value">${escape(registration.registrationId)}</div></div><div><div class="label">Guardian Name / अभिभावक का नाम</div><div class="value">${escape(registration.parentName)}</div></div><div><div class="label">Class / कक्षा &nbsp; | &nbsp; Medium / माध्यम</div><div class="value">${escape(registration.class)} &nbsp; | &nbsp; ${escape(registration.medium)}</div></div><div class="full"><div class="label">School / Coaching Name / विद्यालय / कोचिंग</div><div class="value">${escape(registration.schoolOrCoaching)}</div></div></div></section><section class="section"><h3>EXAMINATION DETAILS / परीक्षा विवरण</h3><div class="grid"><div><div class="label">Exam Date / परीक्षा तिथि</div><div class="value">13 Dec 2026, Sunday</div></div><div><div class="label">Reporting Time / रिपोर्टिंग समय</div><div class="value">10:00 - 10:30 AM</div></div><div><div class="label">Examination Time / परीक्षा समय</div><div class="value">11:00 AM - 12:00 PM</div></div><div><div class="label">Duration / अवधि</div><div class="value">60 Minutes</div></div><div><div class="label">Marks / पूर्णांक</div><div class="value">100</div></div><div><div class="label">Questions / कुल प्रश्न</div><div class="value">40</div></div><div class="full centre"><div class="label">Offline - OMR Based | Examination Centre / परीक्षा केंद्र</div><div class="value">संविलियन विद्यालय, डेलपंडरवा (Delpandarwa), Hardoi, Uttar Pradesh - 241407</div></div></div></section><section class="section"><h3>IMPORTANT INSTRUCTIONS / महत्वपूर्ण निर्देश</h3><div class="instructions"><div>${rows}</div><div>${hindiRows}</div></div></section><section class="section signatures"><div class="sign">Student Signature<br>विद्यार्थी के हस्ताक्षर</div><div class="sign">Guardian Signature<br>अभिभावक के हस्ताक्षर</div><div class="sign">Invigilator Signature<br>परीक्षा निरीक्षक के हस्ताक्षर</div><div class="sign"><img class="signature-image" src="${signature}">Authorised Signatory<br>अधिकृत हस्ताक्षर</div></section><div class="footer">Best of Luck! / परीक्षा के लिए शुभकामनाएँ! &nbsp; www.gyanexia.in</div></div></body></html>`;
  const refinedHtml = html
    .replace(
      "</style>",
      `<style>.header{grid-template-columns:28mm 1fr 31mm}.qr-wrap{text-align:center}.qr{display:block;margin:0 auto;width:23.5mm;height:23.5mm}.qr-caption{margin-top:.4mm;color:#584487;font:6.35pt NotoDev;line-height:1.18;white-space:nowrap}.label{font-size:7.1pt;line-height:1.18}.value{line-height:1.24;overflow-wrap:anywhere}.student .value{min-height:4.2mm}.inst{font-size:7.55pt;line-height:1.31;margin-bottom:1.65mm}.hindi{font-size:7.8pt}.footer{font-size:8.1pt;line-height:1.25}</style>`
    )
    .replace(
      `<img class="qr" src="${qrcode}">`,
      `<div class="qr-wrap"><img class="qr" src="${qrcode}"><div class="qr-caption">Scan to Verify<br>सत्यापन हेतु स्कैन करें</div></div>`
    )
    .replace(
      "Offline - OMR Based | Examination Centre / परीक्षा केंद्र",
      "Offline - OMR Based | Bilingual (Hindi &amp; English) | Examination Centre / परीक्षा केंद्र"
    );

  let executablePath;
  let userDataDir;
  try {
    executablePath = process.env.CHROME_EXECUTABLE_PATH || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : await chromium.executablePath());
    log("assets-loaded", { fontsLoaded: true, logoLoaded: true });
    log("chromium-path-resolved", { runtime: process.platform, executableResolved: Boolean(executablePath) });
    userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "gyanexia-pdf-"));
  } catch (error) {
    activeRenders -= 1;
    log("preflight-failure", { error: error?.code || "renderer preflight failed", activeRenders });
    throw error;
  }
  try { log("chromium-launch-start"); browser = await puppeteer.launch({ executablePath, headless: true, userDataDir, args: process.platform === "win32" ? ["--no-sandbox"] : chromium.args }); log("chromium-launch-success"); const page = await browser.newPage(); page.setDefaultNavigationTimeout(90000); page.on("console", (message) => { if (message.type() === "error") log("browser-console-error", { error: message.text().slice(0, 300) }); }); page.on("requestfailed", (request) => { const url = request.url(); if (!url.startsWith("data:")) log("resource-failure", { resource: new URL(url).origin, error: String(request.failure()?.errorText || "unknown").slice(0, 180) }); }); log("set-content-start"); await page.setContent(refinedHtml, { waitUntil: "domcontentloaded", timeout: 90000 }); log("set-content-success"); log("font-readiness-start"); await page.evaluate(async () => { await Promise.race([document.fonts.ready, new Promise((_, reject) => setTimeout(() => reject(new Error("font timeout")), 30000))]); }); log("font-readiness-success"); log("image-readiness-start"); await page.evaluate(async () => { await Promise.race([Promise.all([...document.images].map((image) => image.decode().catch(() => undefined))), new Promise((_, reject) => setTimeout(() => reject(new Error("image timeout")), 30000))]); }); log("image-readiness-success"); log("pdf-generation-start"); const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } }); log("pdf-generation-success", { pdfBytes: pdf.length }); return pdf; } catch (error) { log("render-failure", { error: String(error?.message || "unknown").slice(0, 300), stack: String(error?.stack || "").split("\n").slice(0, 3).join(" | ").slice(0, 700) }); throw error; } finally { if (browser) { try { await browser.close(); log("browser-cleanup-success"); } catch (error) { log("browser-cleanup-failure", { error: String(error?.message || "unknown").slice(0, 180) }); } } await fs.rm(userDataDir, { recursive: true, force: true }); activeRenders -= 1; log("request-finished", { activeRenders }); }
};
