import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import fs from "fs";

const firebaseConfig = {
  apiKey: "AIzaSyCCPcpWeJAKhoGU0x3cF7rH5ACtm55vIjE",
  authDomain: "single-pro-admin.firebaseapp.com",
  projectId: "single-pro-admin",
  storageBucket: "single-pro-admin.firebasestorage.app",
  messagingSenderId: "102756725321",
  appId: "1:102756725321:web:1dc51fdcc322c2982f4598"
};

const app = initializeApp(firebaseConfig);

async function run() {
  console.log("Initializing Firebase AI Logic...");
  try {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    const model = getGenerativeModel(ai, { model: "gemini-2.5-flash" });
    
    console.log("Calling Gemini API with text prompt...");
    const result = await model.generateContent("Hello, respond with 'Success' if you can read this.");
    const response = await result.response;
    console.log("Gemini Response:", response.text());
  } catch (err) {
    console.error("Gemini API Error:", err);
  }
}

run().then(() => process.exit(0));
