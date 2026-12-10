import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { API_BASE_URL } from "../services/api";
import "./Auth.css";

export default function VerifyAdmitCard() {
  const { token } = useParams();
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    const verify = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/admit-cards/verify-qr/${encodeURIComponent(token)}`,
          { credentials: "include", signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));
        setStatus(response.ok && data.valid ? "valid" : "invalid");
      } catch (error) {
        if (error.name !== "AbortError") setStatus("invalid");
      }
    };

    verify();
    return () => controller.abort();
  }, [token]);

  const valid = status === "valid";
  const loading = status === "loading";

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <p className="auth-eyebrow">GYANEXIA</p>
          <h1>{loading ? "Verifying…" : valid ? "Valid Admit Card" : "Unable to Verify"}</h1>
          <p>{loading ? "सत्यापन जारी है" : valid ? "वैध प्रवेश पत्र" : "प्रवेश पत्र सत्यापित नहीं हो सका"}</p>
        </div>
        {!loading && (
          <p className={valid ? "auth-success" : "auth-error"}>
            {valid
              ? "This QR code belongs to an authentic Gyanexia admit card."
              : "This QR code is invalid, expired, or has not been issued by Gyanexia."}
          </p>
        )}
      </div>
    </div>
  );
}
