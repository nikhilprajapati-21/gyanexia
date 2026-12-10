import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (process.env.PDF_PREVIEW_MODE !== "true") {
      await connectDB();
    } else if (!process.env.PDF_PREVIEW_SECRET) {
      throw new Error("PDF_PREVIEW_SECRET is required when PDF_PREVIEW_MODE is enabled.");
    }

    app.listen(PORT, "0.0.0.0", () => {
      console.log(
        `API server listening on port ${PORT}`
      );
    });
  } catch (error) {
    console.error(
      "Unable to start API server:",
      error.message
    );

    process.exit(1);
  }
};

startServer();
