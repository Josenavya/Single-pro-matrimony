/**
 * Calculates profile completeness and base authenticity score.
 */

export const calculateProfileScore = (userData) => {
  let completeness = 0;
  let authenticityBase = 50; // Starting midpoint
  const reports = [];

  // 1. Completeness Checks
  if (userData.fullName) completeness += 10;
  if (userData.gender) completeness += 5;
  if (userData.dateOfBirth) completeness += 5;
  if (userData.denomination) completeness += 10;
  if (userData.aboutMe && userData.aboutMe.length > 50) completeness += 20;
  if (userData.profileImageUrl) completeness += 30; // High weight for photo
  if (userData.interests && userData.interests.length > 0) completeness += 10;
  if (userData.location) completeness += 10;

  // 2. Authenticity Boosters
  if (userData.emailVerified) authenticityBase += 20;
  if (userData.profileImageUrl) authenticityBase += 15;
  if (userData.aboutMe && userData.aboutMe.length > 100) authenticityBase += 10;
  
  // 3. Suspicion Markers (applied later in fakeProfileDetector)

  return {
    completeness: Math.min(100, completeness),
    baseAuthenticity: Math.min(100, authenticityBase)
  };
};
