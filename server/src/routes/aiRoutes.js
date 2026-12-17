import express from "express";
import rateLimit from "express-rate-limit";

import { chatWithAI } from "../controllers/aiController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Gyanexia AI is temporarily busy. Please try again in a few minutes." },
});

router.post("/chat", aiLimiter, protect, chatWithAI);

export default router;
