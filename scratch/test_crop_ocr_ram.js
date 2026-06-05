import { Jimp } from "jimp";
import { createWorker } from "tesseract.js";

async function run() {
  console.log("Loading image...");
  const image = await Jimp.read("https://lh3.googleusercontent.com/d/1eHz1DoKokK-LSilt03aFt5tze6VdJbAE");
  const W = image.bitmap.width;
  const H = image.bitmap.height;
  console.log(`Dimensions: ${W} x ${H}`);

  const worker = await createWorker("eng+tam");

  const regions = [
    {
      name: "address_name",
      x: Math.round(0.35 * W),
      y: Math.round(0.28 * H),
      w: Math.round(0.45 * W),
      h: Math.round(0.12 * H)
    },
    {
      name: "aadhaar_middle",
      x: Math.round(0.25 * W),
      y: Math.round(0.57 * H),
      w: Math.round(0.55 * W),
      h: Math.round(0.08 * H)
    },
    {
      name: "bottom_card",
      x: Math.round(0.35 * W),
      y: Math.round(0.72 * H),
      w: Math.round(0.50 * W),
      h: Math.round(0.22 * H)
    }
  ];

  for (const region of regions) {
    console.log(`\n--- Region: ${region.name} ---`);
    const cropped = image.clone().crop({ x: region.x, y: region.y, w: region.w, h: region.h });
    cropped.resize({ w: region.w * 2, h: region.h * 2 });
    cropped.greyscale();
    
    const buffer = await cropped.getBuffer("image/png");
    const { data: { text, confidence } } = await worker.recognize(buffer);
    console.log(`Confidence: ${confidence}%`);
    console.log(`Text:\n${text}`);
  }

  await worker.terminate();
}

run().then(() => process.exit(0));
