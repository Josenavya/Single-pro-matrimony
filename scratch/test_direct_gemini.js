async function run() {
  const apiKey = "AIzaSyCCPcpWeJAKhoGU0x3cF7rH5ACtm55vIjE";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  
  console.log("Calling direct Gemini API via fetch...");
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: "Respond with 'Direct API Success' if you can read this." }
            ]
          }
        ]
      })
    });
    
    console.log("Response Status:", response.status);
    const resJson = await response.json();
    console.log("Response Body:", JSON.stringify(resJson, null, 2));
  } catch (err) {
    console.error("Direct API Fetch Error:", err);
  }
}

run().then(() => process.exit(0));
