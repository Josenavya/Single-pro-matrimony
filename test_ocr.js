import { createWorker } from "tesseract.js";

const imageUrl = "https://lh3.googleusercontent.com/d/1Lthy0c3DmMsWQ9LOZibrXqRqgarTGsZ6=w1600";

async function run() {
  console.log("Initializing Tesseract worker for eng+tam...");
  const worker = await createWorker("eng+tam");
  console.log("Running OCR on:", imageUrl);
  
  try {
    const { data: { text, confidence } } = await worker.recognize(imageUrl);
    console.log("\n=== Extracted Text ===");
    console.log(text);
    console.log("======================");
    console.log("OCR Confidence:", confidence);
  } catch (err) {
    console.error("OCR Error:", err);
  } finally {
    await worker.terminate();
  }
}

run().then(() => process.exit(0));
