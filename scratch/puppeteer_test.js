import puppeteer from 'puppeteer';

(async () => {
  try {
    const importFirebaseAI = await import('firebase/ai');
    console.log("Firebase AI exports:", Object.keys(importFirebaseAI));
  } catch(e) {
    console.error("Failed to import firebase/ai:", e.message);
  }
})();
