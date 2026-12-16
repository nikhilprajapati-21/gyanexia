import mongoose from "mongoose";

const admitCardSettingsSchema = new mongoose.Schema(
  {
    competition: { type: mongoose.Schema.Types.ObjectId, ref: "Competition", required: true, unique: true, index: true },
    // Public downloads are opt-in. Administrative previews and QR verification
    // remain available independently of this public release flag.
    enabled: { type: Boolean, default: false },
    releaseAt: { type: Date, required: true },
    reportingStart: { type: String, default: "10:00 AM" },
    reportingEnd: { type: String, default: "10:30 AM" },
    examStart: { type: String, default: "11:00 AM" },
    examEnd: { type: String, default: "12:00 PM" },
    duration: { type: String, default: "60 Minutes / 60 मिनट" },
    maximumMarks: { type: Number, default: 100 },
    totalQuestions: { type: Number, default: 40 },
    examMode: { type: String, default: "Offline – OMR Based / ऑफलाइन – OMR आधारित" },
    examinationCentre: { type: String, required: true },
    instructions: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("AdmitCardSettings", admitCardSettingsSchema);
