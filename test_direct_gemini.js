const apiKey = "AIzaSyCCPcpWeJAKhoGU0x3cF7rH5ACtm55vIjE";
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

async function run() {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: "Hello, respond with 'Success' if you can read this."
              }
            ]
          }
        ]
      })
    });
    console.log("Status:", response.status);
    const text = await response.text();
    console.log("Response:", text);
  } catch (err) {
    console.error("Error:", err);
  }
}

run().then(() => process.exit(0));
