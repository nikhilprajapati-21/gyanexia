import mongoose from "mongoose";

const admitCardSchema = new mongoose.Schema(
  {
    registration: { type: mongoose.Schema.Types.ObjectId, ref: "Registration", required: true, unique: true, index: true },
    competition: { type: mongoose.Schema.Types.ObjectId, ref: "Competition", required: true, index: true },
    verificationToken: { type: String, required: true, unique: true, index: true, select: false },
    firstDownloadedAt: { type: Date, default: null },
    lastDownloadedAt: { type: Date, default: null },
    downloadCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("AdmitCard", admitCardSchema);
