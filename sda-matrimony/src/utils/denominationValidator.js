/**
 * Checks if the user's description and interests are consistent with their chosen denomination.
 */

import { suspiciousWords, christianContextKeywords } from './suspiciousWords';

export const validateDenominationConsistency = (denomination, aboutMe) => {
  if (!denomination || !aboutMe) return { isConsistent: true, score: 100 };

  const aboutMeLower = aboutMe.toLowerCase();
  const flags = [];

  // Rule 1: Direct contradiction check
  const contradictionPhrases = ["not christian", "don't believe", "atheist", "just for fun", "no religion", "other religion"];
  if (contradictionPhrases.some(phrase => aboutMeLower.includes(phrase))) {
    flags.push(`Description contradicts Christian values despite selecting ${denomination}`);
  }

  // Rule 2: Seventh-day Adventist specific context
  if (denomination === "Seventh-day Adventist") {
    const sdaKeywords = ["sda", "adventist", "sabbath", "ellen white", "28 beliefs", "vegetarian", "health message"];
    const hasSDAContext = sdaKeywords.some(kw => aboutMeLower.includes(kw));
    // We don't flag if they don't mention SDA keywords, but we can boost authenticity if they do.
  }

  // Rule 3: General Christian keywords presence
  const christianKeywordsCount = christianContextKeywords.filter(kw => aboutMeLower.includes(kw)).length;
  if (christianKeywordsCount === 0 && aboutMe.split(' ').length > 20) {
    flags.push("Description is long but contains zero Christian-related keywords");
  }

  return {
    isSuspicious: flags.length > 0,
    reasons: flags,
    score: Math.max(0, 100 - flags.length * 30)
  };
};
