import { createWorker } from "tesseract.js";
import fs from "fs";

async function run() {
  console.log("Initializing local Tesseract worker...");
  const worker = await createWorker("eng");
  console.log("Running OCR on local aadhaar.png...");
  try {
    const { data: { text, confidence } } = await worker.recognize("./aadhaar.png");
    console.log("OCR Confidence:", confidence);
    console.log("\n=== Extracted Text ===");
    console.log(text);
    fs.writeFileSync("extracted_text.txt", text);
  } catch (err) {
    console.error("OCR Error:", err);
  } finally {
    await worker.terminate();
  }
}

run().then(() => process.exit(0));
