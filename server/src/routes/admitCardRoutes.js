import express from "express";
import rateLimit from "express-rate-limit";
import {
  adminPreview,
  downloadMyAdmitCard,
  downloadPublicAdmitCard,
  getMyAdmitCards,
  getSettings,
  publicAvailability,
  syntheticAdminPreview,
  upsertSettings,
  verifyPublicRegistration,
  verifyQrToken,
} from "../controllers/admitCardController.js";
import { adminOrSuperAdmin, optionalProtect, protect, studentOnly, superAdminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();
const publicLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many requests. Please try again later." } });

router.get("/availability", publicAvailability);
router.post("/verify", publicLimiter, verifyPublicRegistration);
router.get("/download/:token", publicLimiter, downloadPublicAdmitCard);
router.get("/verify-qr/:token", optionalProtect, verifyQrToken);

router.use(protect);
router.get("/student", studentOnly, getMyAdmitCards);
router.get("/student/:registrationId/download", studentOnly, publicLimiter, downloadMyAdmitCard);

router.use(adminOrSuperAdmin);
router.get("/admin/settings", superAdminOnly, getSettings);
router.get("/admin/synthetic-preview", superAdminOnly, syntheticAdminPreview);
router.get("/admin/preview/:registrationId", superAdminOnly, adminPreview);
router.put("/admin/settings", superAdminOnly, upsertSettings);

export default router;
