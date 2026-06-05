import { Jimp } from "jimp";
import { createWorker } from "tesseract.js";

// Helper to mock convertGDriveUrl
const convertGDriveUrl = (url) => {
  return "https://lh3.googleusercontent.com/d/1eHz1DoKokK-LSilt03aFt5tze6VdJbAE";
};

// Helper to extract year from any DOB/YOB string
const getYearFromDob = (dobStr) => {
  if (!dobStr) return "";
  const match = dobStr.match(/\d{4}$/);
  return match ? match[0] : dobStr;
};

async function run() {
  const imageUrl = "https://lh3.googleusercontent.com/d/1eHz1DoKokK-LSilt03aFt5tze6VdJbAE";
  console.log("Loading image...");
  const img = await Jimp.read(imageUrl);
  const W = img.bitmap.width;
  const H = img.bitmap.height;
  console.log(`Dimensions: ${W} x ${H}`);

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

  const worker = await createWorker("eng+tam");
  
  let combinedText = "";
  let totalConfidence = 0;

  for (const region of regions) {
    const cropped = img.clone().crop({ x: region.x, y: region.y, w: region.w, h: region.h });
    // Scale up 2x
    cropped.resize({ w: region.w * 2, h: region.h * 2 });
    cropped.greyscale();
    
    // Apply thresholding (gray > 130 becomes 255 else 0)
    cropped.scan(0, 0, cropped.bitmap.width, cropped.bitmap.height, function(x, y, idx) {
      const r = this.bitmap.data[idx];
      const g = this.bitmap.data[idx + 1];
      const b = this.bitmap.data[idx + 2];
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const val = gray > 130 ? 255 : 0;
      this.bitmap.data[idx] = val;
      this.bitmap.data[idx + 1] = val;
      this.bitmap.data[idx + 2] = val;
    });

    const buffer = await cropped.getBuffer("image/png");
    const result = await worker.recognize(buffer);
    combinedText += "\n" + result.data.text;
    totalConfidence += result.data.confidence;
  }

  await worker.terminate();

  const ocrConfidence = Math.round(totalConfidence / regions.length);
  console.log("=== COMBINED TEXT ===\n", combinedText);
  console.log("=== CONFIDENCE ===", ocrConfidence);

  let extractedName = "";
  let extractedDOB = "";
  let extractedGender = "";
  let extractedIdNumber = "";

  // 1. Aadhaar spaced
  const aadhaarSpaced = combinedText.match(/\b(\d{4})\s+(\d{4})\s+(\d{4})\b/);
  if (aadhaarSpaced) {
    extractedIdNumber = `${aadhaarSpaced[1]} ${aadhaarSpaced[2]} ${aadhaarSpaced[3]}`;
  } else {
    const compact = combinedText.match(/\b(\d{12})\b/);
    if (compact) {
      extractedIdNumber = compact[1].replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3");
    } else {
      const dashed = combinedText.match(/\b(\d{4})-(\d{4})-(\d{4})\b/);
      if (dashed) extractedIdNumber = `${dashed[1]} ${dashed[2]} ${dashed[3]}`;
    }
  }

  // 2. DOB
  const dobLabelMatch = combinedText.match(
    /(?:DOB|D\.O\.B|Date\s*of\s*Birth|Birth|பிறந்த\s*நாள்)[:\s/]+(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/i
  );
  if (dobLabelMatch) {
    extractedDOB = dobLabelMatch[3];
  } else {
    const dateMatch = combinedText.match(/\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})\b/);
    if (dateMatch) {
      extractedDOB = dateMatch[3];
    } else {
      const yobMatch = combinedText.match(/(?:YOB|Year\s*of\s*Birth|Birth|பிறந்தவருடம்|வருடம்)[:\s/]+(\d{4})/i);
      if (yobMatch) extractedDOB = yobMatch[1];
    }
  }

  // 3. Gender
  if (/female|femalo|பெண்/i.test(combinedText)) {
    extractedGender = "Female";
  } else if (/male|malo|ஆண்/i.test(combinedText)) {
    extractedGender = "Male";
  }

  // 4. Name
  const lines = combinedText.split("\n").map(l => l.trim()).filter(Boolean);
  const NOISE_WORDS = /government|india|election|commission|card|father|address|unique|identification|authority|male|female|dob|yob|date|birth|aadhaar|aadhar|आधार|भारत|सरकार|மேரா|மேரா|मेरा|பிறந்த|பெண்|ஆண்|signature|issue|uid|uidai|pirantha|penn|mera|pehchan|pahchan/i;

  let nameCandidate = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/(?:S\/0|S\/O|D\/O|W\/O|Father|Care\s*of|C\/O)/i.test(line) && i > 0) {
      const prevLine = lines[i - 1].replace(/[^a-zA-Z\s'.]/g, "").trim();
      if (
        prevLine.length >= 3 &&
        prevLine.length <= 30 &&
        /[A-Za-z]{2,}/.test(prevLine) &&
        !NOISE_WORDS.test(lines[i - 1])
      ) {
        nameCandidate = prevLine;
        break;
      }
    }
  }

  if (!nameCandidate) {
    for (const line of lines) {
      const cleaned = line.replace(/[^a-zA-Z\s'.]/g, "").trim();
      if (
        cleaned.length >= 3 &&
        cleaned.length <= 30 &&
        /[A-Za-z]{2,}/.test(cleaned) &&
        !NOISE_WORDS.test(line) &&
        !/^\d+$/.test(cleaned)
      ) {
        nameCandidate = cleaned;
        break;
      }
    }
  }

  extractedName = nameCandidate || "Not Clear";

  console.log("\n=== PARSED VALUES ===");
  console.log("Name:", extractedName);
  console.log("DOB:", extractedDOB);
  console.log("Gender:", extractedGender);
  console.log("ID:", extractedIdNumber);
}

run().then(() => process.exit(0));
