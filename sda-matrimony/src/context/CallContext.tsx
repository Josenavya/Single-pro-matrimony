import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, doc, updateDoc, where, or } from 'firebase/firestore';
import { useApp } from './AppContext';
import { useWebRTC, UseWebRTCReturn } from '../hooks/useWebRTC';

export interface CallContextType extends UseWebRTCReturn {
  incomingCall: any;
  activeCallMatch: any;
  showGMeetCall: boolean;
  showCallingScreen: boolean;
  callStatusMessage: string;
  isCallerRole: boolean;
  callDuration: number;
  completedCallMatch: any | null;
  clearCompletedCallMatch: () => void;
  triggerOutboundCall: (match: any) => void;
  acceptIncomingCall: () => Promise<void>;
  rejectIncomingCall: () => Promise<void>;
  finishCall: () => Promise<void>;
}

const CallContext = createContext<CallContextType | null>(null);

export function CallProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useApp();

  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [activeCallMatch, setActiveCallMatch] = useState<any>(null);
  const [showGMeetCall, setShowGMeetCall] = useState(false);
  const [showCallingScreen, setShowCallingScreen] = useState(false);
  const [callStatusMessage, setCallStatusMessage] = useState("Ringing...");
  const [isCallerRole, setIsCallerRole] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [completedCallMatch, setCompletedCallMatch] = useState<any>(null);

  const clearCompletedCallMatch = useCallback(() => {
    setCompletedCallMatch(null);
  }, []);

  const handleCallEnded = useCallback(() => {
    setShowGMeetCall(false);
    setShowCallingScreen(false);
    setActiveCallMatch(null);
    setCallDuration(0);
  }, []);

  const webRTC = useWebRTC(handleCallEnded);

  // Global listener for incoming calls
  useEffect(() => {
    if (!currentUser?.uid) return;

    const q = query(collection(db, "matches"), or(where("user1Id", "==", currentUser.uid), where("user2Id", "==", currentUser.uid)));
    const unsub = onSnapshot(q, (snap) => {
      let foundIncoming: any = null;
      snap.forEach(docSnap => {
        const data = docSnap.data();
        if (data.user1Id === currentUser.uid || data.user2Id === currentUser.uid) {
          const partnerId = data.user1Id === currentUser.uid ? data.user2Id : data.user1Id;
          
          if (data.gmeetStatus === 'calling' && data.callerId !== currentUser.uid) {
            foundIncoming = { id: docSnap.id, ...data, partnerId };
          }
        }
      });
      setIncomingCall(foundIncoming);
    });

    return () => unsub();
  }, [currentUser?.uid]);

  // Caller: Start outbound call
  const triggerOutboundCall = useCallback(async (match: any) => {
    if (!currentUser?.uid) return;
    
    setCallStatusMessage("Ringing...");
    setActiveCallMatch(match);
    setIsCallerRole(true);
    setShowCallingScreen(true);
    setShowGMeetCall(false);
    
    try {
      await updateDoc(doc(db, "matches", match.id), {
        gmeetStatus: "calling",
        callerId: currentUser.uid,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Failed to trigger outbound call:", err);
      handleCallEnded();
    }
  }, [currentUser, handleCallEnded]);

  // Callee: Accept incoming call
  const acceptIncomingCall = useCallback(async () => {
    if (!incomingCall) return;
    
    setActiveCallMatch(incomingCall);
    setIsCallerRole(false);
    setIncomingCall(null);
    setShowCallingScreen(true);
    setCallStatusMessage("Connecting secure vault...");
    
    try {
      await updateDoc(doc(db, "matches", incomingCall.id), {
        gmeetStatus: "accepted",
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Failed to accept call:", err);
      handleCallEnded();
    }
  }, [incomingCall, handleCallEnded]);

  // Callee: Reject incoming call
  const rejectIncomingCall = useCallback(async () => {
    if (!incomingCall) return;
    try {
      await updateDoc(doc(db, "matches", incomingCall.id), {
        gmeetStatus: "rejected",
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Failed to reject call:", err);
    }
    setIncomingCall(null);
  }, [incomingCall]);

  // Both: End Call
  const finishCall = useCallback(async () => {
    if (activeCallMatch?.id) {
      await webRTC.endCall(activeCallMatch.id);
      setCompletedCallMatch(activeCallMatch); // Save for review
    }
    handleCallEnded();
  }, [activeCallMatch, webRTC, handleCallEnded]);

  // Sync state when call gets active/accepted
  useEffect(() => {
    if (activeCallMatch?.id) {
      const unsub = onSnapshot(doc(db, "matches", activeCallMatch.id), (docSnap) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data();
        
        setActiveCallMatch((prev: any) => ({ ...prev, ...data }));

        if (data.gmeetStatus === 'rejected') {
          setCallStatusMessage("Call declined");
          setTimeout(() => handleCallEnded(), 2000);
        } else if (data.gmeetStatus === 'completed') {
          setCompletedCallMatch(prev => prev || { id: docSnap.id, ...data }); // Save for review if completed remotely
          handleCallEnded();
        } else if (isCallerRole && data.gmeetStatus === 'accepted' && !showGMeetCall) {
          setShowGMeetCall(true);
          setShowCallingScreen(false);
        }
      });
      return () => unsub();
    }
  }, [activeCallMatch?.id, isCallerRole, showGMeetCall, handleCallEnded]);

  // Trigger WebRTC connections automatically when appropriate
  useEffect(() => {
    if (showCallingScreen && isCallerRole && activeCallMatch?.id && !showGMeetCall) {
      // Caller triggers startCall immediately when ringing begins
      // WebRTC startCall manages creating the offer
      webRTC.startCall(activeCallMatch.id);
    }
  }, [showCallingScreen, isCallerRole, activeCallMatch?.id, showGMeetCall, webRTC.startCall]); // Note: watch out for duplicate calls here. Wait, WebRTC handles duplicate protections.

  useEffect(() => {
    if (showCallingScreen && !isCallerRole && activeCallMatch?.id && !showGMeetCall) {
      // Callee triggers answerCall immediately when they accept
      setShowGMeetCall(true);
      setShowCallingScreen(false);
      webRTC.answerCall(activeCallMatch.id);
    }
  }, [showCallingScreen, isCallerRole, activeCallMatch?.id, showGMeetCall, webRTC.answerCall]);

  // Call duration counter
  useEffect(() => {
    let interval: any;
    if (showGMeetCall) {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [showGMeetCall]);


  return (
    <CallContext.Provider value={{
      ...webRTC,
      incomingCall,
      activeCallMatch,
      showGMeetCall,
      showCallingScreen,
      callStatusMessage,
      isCallerRole,
      callDuration,
      completedCallMatch,
      clearCompletedCallMatch,
      triggerOutboundCall,
      acceptIncomingCall,
      rejectIncomingCall,
      finishCall
    }}>
      {children}
    </CallContext.Provider>
  );
}

export function useCallContext() {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error("useCallContext must be used within a CallProvider");
  }
  return context;
}
