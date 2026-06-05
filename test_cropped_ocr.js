import { Jimp } from "jimp";
import { createWorker } from "tesseract.js";
import fs from "fs";

async function run() {
  console.log("Loading image using Jimp...");
  const image = await Jimp.read("./aadhaar.png");
  const W = image.bitmap.width;
  const H = image.bitmap.height;
  console.log(`Image loaded. Dimensions: ${W} x ${H}`);

  // Create worker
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
    console.log(`\n--- Processing Region: ${region.name} ---`);
    const cropped = image.clone().crop({ x: region.x, y: region.y, w: region.w, h: region.h });
    
    // Scale up the cropped region by 2x for better resolution
    cropped.resize({ w: region.w * 2, h: region.h * 2 });

    // Apply binarization / thresholding or grayscale if needed
    cropped.greyscale();

    const buffer = await cropped.getBuffer("image/png");
    fs.writeFileSync(`crop_${region.name}.png`, buffer);

    try {
      const { data: { text, confidence } } = await worker.recognize(buffer);
      console.log(`Confidence: ${confidence}%`);
      console.log(`Text:\n${text}`);
    } catch (e) {
      console.error(`OCR Error for region ${region.name}:`, e);
    }
  }

  await worker.terminate();
}

run().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
