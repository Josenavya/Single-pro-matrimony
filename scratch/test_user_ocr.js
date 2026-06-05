import { createWorker } from "tesseract.js";

async function testUserOcr() {
  const imageUrl = "https://lh3.googleusercontent.com/d/1eHz1DoKokK-LSilt03aFt5tze6VdJbAE";
  console.log("Initializing Tesseract...");
  const worker = await createWorker("eng+tam");
  console.log("Running OCR on:", imageUrl);
  try {
    const { data: { text, confidence } } = await worker.recognize(imageUrl);
    console.log("=== CONFIDENCE ===", confidence);
    console.log("=== TEXT ===");
    console.log(text);
  } catch (err) {
    console.error("OCR failed:", err);
  } finally {
    await worker.terminate();
  }
}

testUserOcr().then(() => process.exit(0));
