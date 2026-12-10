import "dotenv/config";
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (process.env.PDF_PREVIEW_MODE === "true") {
    if (!process.env.PDF_PREVIEW_SECRET) throw new Error("PDF_PREVIEW_SECRET is required when PDF_PREVIEW_MODE is enabled.");
    const { default: previewApp } = await import("./previewApp.js");
    previewApp.listen(PORT, "0.0.0.0", () => console.log(`PDF preview server listening on port ${PORT}`));
    return;
  }
  const [{ default: app }, { default: connectDB }] = await Promise.all([import("./app.js"), import("./config/db.js")]);
  await connectDB();
  app.listen(PORT, "0.0.0.0", () => console.log(`API server listening on port ${PORT}`));
};

startServer().catch((error) => { console.error("Unable to start server:", error.message); process.exit(1); });
