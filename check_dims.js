import fs from "fs";

function checkImage(filename) {
  if (!fs.existsSync(filename)) {
    console.log(`${filename} does not exist.`);
    return;
  }
  const buffer = fs.readFileSync(filename);
  console.log(`${filename} size:`, buffer.length);
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  console.log(`${filename} dimensions:`, width, "x", height);
}

checkImage("./public/test_aadhaar.png");
checkImage("./aadhaar.png");
process.exit(0);
