import { db } from '../firebase';
import { collection, query, where, getDocs, doc, writeBatch } from 'firebase/firestore';

export const syncUserMatches = async (
  uid: string,
  updates: { fullName?: string; photo?: string; denomination?: string }
) => {
  if (!uid) return;
  try {
    const matchesRef = collection(db, 'matches');
    
    // Query matches where this user is user1
    const q1 = query(matchesRef, where('user1Id', '==', uid));
    const snap1 = await getDocs(q1);
    
    // Query matches where this user is user2
    const q2 = query(matchesRef, where('user2Id', '==', uid));
    const snap2 = await getDocs(q2);
    
    const batch = writeBatch(db);
    let count = 0;
    
    snap1.forEach((document) => {
      const docRef = doc(db, 'matches', document.id);
      const updatePayload: Record<string, any> = {
        updatedAt: new Date().toISOString()
      };
      if (updates.fullName !== undefined) updatePayload.user1Name = updates.fullName;
      if (updates.photo !== undefined) updatePayload.user1Photo = updates.photo;
      if (updates.denomination !== undefined) updatePayload.user1Denomination = updates.denomination;
      
      batch.update(docRef, updatePayload);
      count++;
    });
    
    snap2.forEach((document) => {
      const docRef = doc(db, 'matches', document.id);
      const updatePayload: Record<string, any> = {
        updatedAt: new Date().toISOString()
      };
      if (updates.fullName !== undefined) updatePayload.user2Name = updates.fullName;
      if (updates.photo !== undefined) updatePayload.user2Photo = updates.photo;
      if (updates.denomination !== undefined) updatePayload.user2Denomination = updates.denomination;
      
      batch.update(docRef, updatePayload);
      count++;
    });
    
    if (count > 0) {
      await batch.commit();
      console.log(`Successfully synchronized ${count} match documents for user ${uid}`);
    }
  } catch (err) {
    console.error('Failed to sync user matches cached fields:', err);
  }
};
