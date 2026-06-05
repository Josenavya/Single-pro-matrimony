/**
 * The main orchestrator for profile moderation and authenticity detection.
 */

import { validateName } from './christianNameValidator';
import { validateDenominationConsistency } from './denominationValidator';
import { calculateProfileScore } from './profileScorer';
import { suspiciousWords } from './suspiciousWords';

export const detectFakeProfile = (userData) => {
  const flags = [];
  let suspicionScore = 0;

  // 1. Validate Name
  const nameResult = validateName(userData.fullName);
  if (nameResult.isSuspicious) {
    flags.push(...nameResult.reasons);
    suspicionScore += 30;
  }

  // 2. Check Description for Suspicious Keywords
  const aboutMe = (userData.aboutMe || "").toLowerCase();
  const foundSuspiciousWords = suspiciousWords.filter(word => aboutMe.includes(word));
  if (foundSuspiciousWords.length > 0) {
    flags.push(`Description contains suspicious keywords: ${foundSuspiciousWords.join(', ')}`);
    suspicionScore += (foundSuspiciousWords.length * 15);
  }

  // 3. Denomination Consistency
  const denomResult = validateDenominationConsistency(userData.denomination, userData.aboutMe);
  if (denomResult.isSuspicious) {
    flags.push(...denomResult.reasons);
    suspicionScore += 25;
  }

  // 4. Contact Info in Text (Spam prevention)
  const contactPatterns = [
    /\d{10,}/, // Phone numbers
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/, // Emails
    /t\.me\//, // Telegram
    /wa\.me\// // WhatsApp
  ];
  if (contactPatterns.some(pattern => pattern.test(userData.aboutMe || ""))) {
    flags.push("Contains contact information in public description (Potential Scam)");
    suspicionScore += 40;
  }

  // 5. Photo Presence
  if (!userData.profileImageUrl) {
    flags.push("No profile photo uploaded");
    suspicionScore += 20;
  }

  // 6. Final Scoring
  const baseScores = calculateProfileScore(userData);
  const authenticityScore = Math.max(0, baseScores.baseAuthenticity - (suspicionScore / 2));

  return {
    uid: userData.uid,
    authenticityScore: Math.round(authenticityScore),
    suspicionScore: Math.min(100, suspicionScore),
    aiFlags: flags,
    profileCompleteness: baseScores.completeness,
    adminReviewRequired: suspicionScore > 40 || flags.length >= 2,
    createdAt: new Date().toISOString()
  };
};
