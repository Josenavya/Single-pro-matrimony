import { db } from '../firebase';
import { doc, setDoc, getDoc, collection, updateDoc } from 'firebase/firestore';
import { detectFakeProfile } from '../utils/fakeProfileDetector';

/**
 * Service to handle profile moderation logic and Firestore synchronization.
 */
export const profileModerationService = {
  /**
   * Performs an automated moderation check on a user profile.
   * @param {Object} userData The full user data object.
   * @returns {Promise<Object>} The results of the moderation check.
   */
  async runModeration(userData) {
    if (!userData || !userData.uid) {
      console.error("Invalid user data for moderation");
      return null;
    }

    const results = detectFakeProfile(userData);

    try {
      // Save results to the 'profileModeration' collection
      await setDoc(doc(db, 'profileModeration', userData.uid), {
        ...results,
        reviewedByAdmin: false,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // Update the main user document with a flag if review is required
      await updateDoc(doc(db, 'users', userData.uid), {
        moderationStatus: results.adminReviewRequired ? 'pending_review' : 'clear',
        authenticityScore: results.authenticityScore
      });

      return results;
    } catch (error) {
      console.error("Error saving moderation results:", error);
      throw error;
    }
  },

  /**
   * Fetches moderation results for a specific user.
   */
  async getModerationResult(uid) {
    try {
      const docSnap = await getDoc(doc(db, 'profileModeration', uid));
      return docSnap.exists() ? docSnap.data() : null;
    } catch (error) {
      console.error("Error fetching moderation result:", error);
      return null;
    }
  },

  /**
   * Admin action to approve or reject a flagged profile.
   */
  async adminReviewProfile(uid, status, adminId) {
    try {
      await updateDoc(doc(db, 'profileModeration', uid), {
        reviewedByAdmin: true,
        adminDecision: status,
        reviewedAt: new Date().toISOString(),
        reviewedBy: adminId
      });

      await updateDoc(doc(db, 'users', uid), {
        moderationStatus: status === 'approved' ? 'approved' : 'rejected',
        status: status === 'approved' ? 'approved' : 'rejected' // Sync with main account status
      });

      return true;
    } catch (error) {
      console.error("Error in admin review:", error);
      return false;
    }
  }
};
