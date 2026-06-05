/**
 * Converts a Google Drive sharing URL to a directly embeddable image URL.
 *
 * Handles these input formats:
 *  - https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 *  - https://drive.google.com/open?id=FILE_ID
 *  - https://drive.google.com/uc?id=FILE_ID  (already a direct link)
 *
 * Returns:
 *  - https://drive.google.com/thumbnail?id=FILE_ID&sz=w1600
 *    (thumbnail endpoint — works for public files without CORS issues)
 *
 * Non-Google-Drive URLs are returned unchanged.
 */
export function convertGDriveUrl(url) {
  if (!url || typeof url !== "string") return url;

  const cleanUrl = url.trim();
  let fileId = null;

  // 1. Try matching path format: /file/d/FILE_ID or /d/FILE_ID
  if (cleanUrl.includes("drive.google.com") || cleanUrl.includes("docs.google.com")) {
    const pathMatch = cleanUrl.match(/\/(?:file\/d|d)\/([a-zA-Z0-9_-]+)/);
    if (pathMatch) {
      fileId = pathMatch[1];
    }
  }

  // 2. Try matching query param format: ?id=FILE_ID or &id=FILE_ID
  if (!fileId) {
    try {
      const urlObj = new URL(cleanUrl);
      const idParam = urlObj.searchParams.get("id");
      if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
        fileId = idParam;
      }
    } catch (e) {
      const paramMatch = cleanUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (paramMatch) {
        fileId = paramMatch[1];
      }
    }
  }

  // 3. Try matching googleusercontent.com/d/FILE_ID format
  if (!fileId && cleanUrl.includes("googleusercontent.com")) {
    const userContentMatch = cleanUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (userContentMatch) {
      fileId = userContentMatch[1];
    }
  }

  if (fileId) {
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }

  return cleanUrl;
}

export function isValidGDriveUrl(url) {
  if (!url || typeof url !== "string") return false;
  const cleanUrl = url.trim();
  const driveRegex = /^(https?:\/\/)?(www\.)?(drive\.google\.com|docs\.google\.com)\/(file\/d\/[a-zA-Z0-9_-]+\/view|open\?id=[a-zA-Z0-9_-]+|uc\?id=[a-zA-Z0-9_-]+|drive\/u\/\d+\/folders\/[a-zA-Z0-9_-]+|drive\/folders\/[a-zA-Z0-9_-]+)([?#].*)?$/;
  return driveRegex.test(cleanUrl);
}
