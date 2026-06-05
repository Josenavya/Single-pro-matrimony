import { Jimp } from "jimp";

async function run() {
  console.log("Loading image...");
  const image = await Jimp.read("https://lh3.googleusercontent.com/d/1eHz1DoKokK-LSilt03aFt5tze6VdJbAE");
  console.log("Width:", image.bitmap.width, "Height:", image.bitmap.height);
}

run().then(() => process.exit(0));
