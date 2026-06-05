// Cryptographic utilities using the Web Crypto API for E2EE chats

export const bufferToBase64 = (buf: ArrayBuffer): string => {
  const arr = new Uint8Array(buf);
  let str = "";
  for (let i = 0; i < arr.length; i++) {
    str += String.fromCharCode(arr[i]);
  }
  return btoa(str);
};

export const base64ToBuffer = (b64: string): ArrayBuffer => {
  const str = atob(b64);
  const buf = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    buf[i] = str.charCodeAt(i);
  }
  return buf.buffer;
};

// Derives a 256-bit AES-GCM key from a user-supplied PIN and a salt (typically user's UID)
export const deriveKeyFromPIN = async (pin: string, saltStr: string): Promise<CryptoKey> => {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(pin),
    { name: "PBKDF2" },
    false,
    ["deriveKey", "deriveBits"]
  );

  const salt = enc.encode(saltStr);
  return await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 100000,
      hash: "SHA-256"
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
};

// Generates an ECDH keypair for the chat
export const generateChatKeyPair = async (): Promise<CryptoKeyPair> => {
  return await window.crypto.subtle.generateKey(
    {
      name: "ECDH",
      namedCurve: "P-256"
    },
    true, // extractable so we can export JWKs
    ["deriveKey", "deriveBits"]
  );
};

// Encrypts the private key with the PIN key so it can be stored in Firestore
export const encryptPrivateKey = async (
  privateKey: CryptoKey,
  pinKey: CryptoKey
): Promise<{ ciphertext: string; iv: string }> => {
  const jwk = await window.crypto.subtle.exportKey("jwk", privateKey);
  const jwkStr = JSON.stringify(jwk);
  const enc = new TextEncoder();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    pinKey,
    enc.encode(jwkStr)
  );

  return {
    ciphertext: bufferToBase64(ciphertext),
    iv: bufferToBase64(iv)
  };
};

// Decrypts the private key using the PIN key
export const decryptPrivateKey = async (
  ciphertextStr: string,
  ivStr: string,
  pinKey: CryptoKey
): Promise<CryptoKey> => {
  const ciphertext = base64ToBuffer(ciphertextStr);
  const iv = new Uint8Array(base64ToBuffer(ivStr));
  const dec = new TextDecoder();
  
  const decrypted = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    pinKey,
    ciphertext
  );

  const jwkStr = dec.decode(decrypted);
  const jwk = JSON.parse(jwkStr);

  return await window.crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      name: "ECDH",
      namedCurve: "P-256"
    },
    true,
    ["deriveKey", "deriveBits"]
  );
};

// Imports a partner's public key from a JWK string representation
export const importPublicKey = async (jwkStr: string): Promise<CryptoKey> => {
  const jwk = JSON.parse(jwkStr);
  return await window.crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      name: "ECDH",
      namedCurve: "P-256"
    },
    true,
    [] // ECDH public key is not used for derivation directly on its own, it's passed into deriveKey
  );
};

// Derives a shared symmetric AES-GCM key from my private key and the partner's public key
export const deriveSharedKey = async (
  myPrivateKey: CryptoKey,
  partnerPublicKey: CryptoKey
): Promise<CryptoKey> => {
  return await window.crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: partnerPublicKey
    },
    myPrivateKey,
    {
      name: "AES-GCM",
      length: 256
    },
    false,
    ["encrypt", "decrypt"]
  );
};

// Encrypts plaintext message with the shared key
export const encryptMessage = async (
  plaintext: string,
  sharedKey: CryptoKey
): Promise<{ ciphertext: string; iv: string }> => {
  const enc = new TextEncoder();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    sharedKey,
    enc.encode(plaintext)
  );

  return {
    ciphertext: bufferToBase64(ciphertext),
    iv: bufferToBase64(iv)
  };
};

// Decrypts ciphertext message with the shared key
export const decryptMessage = async (
  ciphertextStr: string,
  ivStr: string,
  sharedKey: CryptoKey
): Promise<string> => {
  const ciphertext = base64ToBuffer(ciphertextStr);
  const iv = new Uint8Array(base64ToBuffer(ivStr));
  const dec = new TextDecoder();
  
  const decrypted = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    sharedKey,
    ciphertext
  );
  
  return dec.decode(decrypted);
};
