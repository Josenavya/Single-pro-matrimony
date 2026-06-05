import https from "https";
import fs from "fs";

const imageUrl = "https://lh3.googleusercontent.com/d/1Lthy0c3DmMsWQ9LOZibrXqRqgarTGsZ6=w1600";

https.get(imageUrl, (res) => {
  let chunks = [];
  res.on("data", (chunk) => chunks.push(chunk));
  res.on("end", () => {
    const buffer = Buffer.concat(chunks);
    fs.writeFileSync("aadhaar.png", buffer);
    console.log("Image size (bytes):", buffer.length);
    // Since it's a PNG, the header contains dimensions
    // Width is at offset 16, Height is at offset 20 (both 4 bytes big endian)
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    console.log("Image dimensions:", width, "x", height);
    process.exit(0);
  });
});
