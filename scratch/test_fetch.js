import { convertGDriveUrl } from "../src/utils/gdrive.js";

async function testFetch() {
  const url = "https://drive.google.com/file/d/1eHz1DoKokK-LSilt03aFt5tze6VdJbAE/view?usp=drivesdk";
  const cleanUrl = convertGDriveUrl(url);
  console.log("Clean URL:", cleanUrl);
  
  try {
    const response = await fetch(cleanUrl);
    console.log("Response Status:", response.status);
    console.log("Content-Type:", response.headers.get("content-type"));
    const text = await response.text();
    console.log("Length of text:", text.length);
    console.log("Snippet:", text.substring(0, 500));
  } catch (err) {
    console.error("Fetch failed:", err);
  }
}

testFetch().then(() => process.exit(0));
