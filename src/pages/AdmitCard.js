import React, { useState } from "react";
import { API_BASE_URL, fetchPdfWithRetry } from "../services/api";
import "./Auth.css";

export default function AdmitCard() {
  const [registrationId, setRegistrationId] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");

  const normalizeMobileInput = (value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length > 10 && digits.startsWith("91")
      ? digits.slice(2, 12)
      : digits.slice(0, 10);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError(""); setPdfUrl("");
    if (!/^\d{7}$/.test(registrationId) || !/^[6-9]\d{9}$/.test(mobileNumber)) {
      setError("Registration details could not be verified. Please check your registration number and mobile number.\nरजिस्ट्रेशन विवरण सत्यापित नहीं हो सका। कृपया अपना रजिस्ट्रेशन नंबर और मोबाइल नंबर जाँचें। ");
      return;
    }
    try {
      setLoading(true);
      const verify = await fetch(`${API_BASE_URL}/admit-cards/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registrationId, mobileNumber }) });
      if (!verify.ok) throw new Error();
      const { downloadToken } = await verify.json();
      const response = await fetchPdfWithRetry(
        `${API_BASE_URL}/admit-cards/download/${encodeURIComponent(downloadToken)}`,
        { credentials: "include" }
      );
      if (!response.ok) {
        if (response.status === 503) {
          throw new Error("Admit card generation is temporarily busy. Please try again in a moment.");
        }
        throw new Error();
      }
      setPdfUrl(URL.createObjectURL(await response.blob()));
    } catch (requestError) {
      setError(requestError.message || "Registration details could not be verified. Please check your registration number and mobile number.\nरजिस्ट्रेशन विवरण सत्यापित नहीं हो सका। कृपया अपना रजिस्ट्रेशन नंबर और मोबाइल नंबर जाँचें। ");
    }
    finally { setLoading(false); }
  };
  return <div className="auth-page"><div className="auth-card"><div className="auth-header"><p className="auth-eyebrow">GYANEXIA TALENT HUNT - 2026</p><h1>Download Admit Card</h1><p>प्रवेश पत्र डाउनलोड करें</p></div>{error && <div className="auth-error" style={{whiteSpace:"pre-line"}}>{error}</div>}<form className="auth-form" onSubmit={submit}><div className="form-group"><input value={registrationId} inputMode="numeric" maxLength="7" onChange={(e)=>setRegistrationId(e.target.value.replace(/\D/g,""))} placeholder="Registration Number / रजिस्ट्रेशन नंबर" required /></div><div className="form-group"><input value={mobileNumber} inputMode="tel" onChange={(e)=>setMobileNumber(normalizeMobileInput(e.target.value))} placeholder="Registered Mobile Number / पंजीकृत मोबाइल नंबर" required /></div><button className="auth-submit-btn" disabled={loading}>{loading ? "Verifying…" : "Download Admit Card / प्रवेश पत्र डाउनलोड करें"}</button></form>{pdfUrl && <div className="auth-success"><a href={pdfUrl} target="_blank" rel="noreferrer">Preview Admit Card</a><br/><a href={pdfUrl} download={`Gyanexia_Admit_Card_${registrationId}.pdf`}>Download PDF</a></div>}</div></div>;
}
