/**
 * Validates names for potential spam or non-authentic patterns.
 */

export const validateName = (name) => {
  if (!name) return { isValid: false, reason: "Name is empty" };

  const flags = [];
  const nameLower = name.toLowerCase();

  // Rule 1: Check for excessive numbers
  const digitCount = (name.match(/\d/g) || []).length;
  if (digitCount > 2) {
    flags.push("Excessive numbers in name");
  }

  // Rule 2: Check for celebrity/official keywords
  const officialKeywords = ["admin", "official", "support", "moderator", "manager"];
  if (officialKeywords.some(kw => nameLower.includes(kw))) {
    flags.push("Contains official-sounding keywords");
  }

  // Rule 3: Check for random string patterns (high consonant ratio or repeated chars)
  if (/([^aeiou\s]{5,})/i.test(name)) {
    flags.push("Suspicious consonant sequence");
  }
  
  if (/(.)\1{3,}/.test(name)) { // aaaa
    flags.push("Too many repeated characters");
  }

  // Rule 4: Suspicious keywords
  const suspiciousUsernames = ["hacker", "money", "rich", "demon", "king", "queen", "pro"];
  if (suspiciousUsernames.some(kw => nameLower.includes(kw))) {
    flags.push("Contains suspicious username patterns");
  }

  return {
    isSuspicious: flags.length > 0,
    reasons: flags,
    score: Math.max(0, 100 - flags.length * 25)
  };
};
