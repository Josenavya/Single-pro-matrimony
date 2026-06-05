/**
 * useWebRTC — Real peer-to-peer audio+video call using Firestore as signaling server.
 *
 * Fixed architecture:
 *  1. Caller writes SDP offer → matches/{id}/rtcSignal/data.offer
 *  2. Callee LISTENS (onSnapshot) for offer to appear (not getDoc — handles timing)
 *  3. Callee writes SDP answer → matches/{id}/rtcSignal/data.answer
 *  4. Caller LISTENS for answer
 *  5. Both sides LISTEN for each other's ICE candidates
 *  6. ICE candidates are buffered until remoteDescription is set
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  doc, setDoc, onSnapshot, collection, addDoc, updateDoc, deleteDoc, getDocs
} from 'firebase/firestore';
import { db } from '../firebase';

// Google STUN + free TURN relay for NAT traversal
const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  {
    urls: 'turn:openrelay.metered.ca:80',
    username: 'openrelayproject',
    credential: 'openrelayproject'
  },
  {
    urls: 'turn:openrelay.metered.ca:443',
    username: 'openrelayproject',
    credential: 'openrelayproject'
  },
  {
    urls: 'turns:openrelay.metered.ca:443',
    username: 'openrelayproject',
    credential: 'openrelayproject'
  }
];

export interface UseWebRTCReturn {
  localVideoRef: React.RefObject<HTMLVideoElement>;
  remoteVideoRef: React.RefObject<HTMLVideoElement>;
  isMuted: boolean;
  isVideoOff: boolean;
  isLocalReady: boolean;     // local camera is on
  isRemoteReady: boolean;    // remote stream received
  connectionState: RTCPeerConnectionState | 'idle';
  isInitializing: boolean;
  toggleMute: () => void;
  toggleVideo: () => void;
  /** Call this on the CALLER side once matchId is known */
  startCall: (matchId: string) => Promise<void>;
  /** Call this on the CALLEE side once matchId is known */
  answerCall: (matchId: string) => Promise<void>;
  /** Hang up — cleans up everything */
  endCall: (matchId: string) => Promise<void>;
}

export function useWebRTC(onCallEnded?: () => void): UseWebRTCReturn {
  const peerRef        = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const iceCandidateBuffer = useRef<RTCIceCandidateInit[]>([]);
  const unsubsRef      = useRef<Array<() => void>>([]);

  const localVideoRef  = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const [isMuted,          setIsMuted]          = useState(false);
  const [isVideoOff,       setIsVideoOff]        = useState(false);
  const [isLocalReady,     setIsLocalReady]      = useState(false);
  const [isRemoteReady,    setIsRemoteReady]     = useState(false);
  const [connectionState,  setConnectionState]   = useState<RTCPeerConnectionState | 'idle'>('idle');
  const [isInitializing,   setIsInitializing]    = useState(false);

  // ── Helpers ────────────────────────────────────────────────────────────────

  const stopAllUnsubs = () => {
    unsubsRef.current.forEach(u => u());
    unsubsRef.current = [];
  };

  const stopLocalStream = () => {
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    localStreamRef.current = null;
    setIsLocalReady(false);
  };

  const destroyPeer = () => {
    const p = peerRef.current;
    if (!p) return;
    p.ontrack = null;
    p.onicecandidate = null;
    p.onconnectionstatechange = null;
    p.onsignalingstatechange = null;
    p.close();
    peerRef.current = null;
    setConnectionState('idle');
    setIsRemoteReady(false);
  };

  const cleanup = useCallback(() => {
    stopAllUnsubs();
    destroyPeer();
    stopLocalStream();
    
    // Stop remote stream tracks and clear
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach(t => t.stop());
      remoteStreamRef.current = null;
    }
    
    iceCandidateBuffer.current = [];
  }, []);

  // ── Acquire local camera+mic ───────────────────────────────────────────────

  const acquireLocalStream = async (): Promise<MediaStream> => {
    // If already acquired, reuse
    if (localStreamRef.current) return localStreamRef.current;

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'user'
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000
      }
    });

    localStreamRef.current = stream;

    // Attach to local <video> element
    const attach = () => {
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      } else {
        setTimeout(attach, 100);
      }
    };
    attach();

    setIsLocalReady(true);
    return stream;
  };

  // ── Create RTCPeerConnection ───────────────────────────────────────────────

  const createPeer = (): RTCPeerConnection => {
    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    peer.onconnectionstatechange = () => {
      setConnectionState(peer.connectionState);
      if (
        peer.connectionState === 'disconnected' ||
        peer.connectionState === 'failed' ||
        peer.connectionState === 'closed'
      ) {
        onCallEnded?.();
      }
    };

    // Initialize stable remote MediaStream
    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

    // When remote tracks arrive — add to our stable remoteStream
    peer.ontrack = (event) => {
      console.log('[WebRTC] ontrack track added, kind:', event.track.kind);
      
      if (remoteStreamRef.current) {
        remoteStreamRef.current.addTrack(event.track);
      }
      
      setIsRemoteReady(true);
      
      const attachRemote = () => {
        if (remoteVideoRef.current && remoteStreamRef.current) {
          if (remoteVideoRef.current.srcObject !== remoteStreamRef.current) {
            remoteVideoRef.current.srcObject = remoteStreamRef.current;
          }
          remoteVideoRef.current.play().catch((err) => {
            console.warn('[WebRTC] remote video play error:', err);
          });
        } else {
          setTimeout(attachRemote, 100);
        }
      };
      attachRemote();
    };

    return peer;
  };

  // Apply buffered ICE candidates after remote desc is set
  const flushIceCandidates = async (peer: RTCPeerConnection) => {
    for (const c of iceCandidateBuffer.current) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(c));
      } catch (e) {
        console.warn('[WebRTC] buffered ICE flush error:', e);
      }
    }
    iceCandidateBuffer.current = [];
  };

  const safeAddIceCandidate = async (peer: RTCPeerConnection, candidateInit: RTCIceCandidateInit) => {
    if (peer.remoteDescription && peer.remoteDescription.type) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidateInit));
      } catch (e) {
        console.warn('[WebRTC] ICE error:', e);
      }
    } else {
      // Buffer — remote description not set yet
      iceCandidateBuffer.current.push(candidateInit);
    }
  };

  // Clean up old Firestore signaling docs so stale data doesn't interfere
  const cleanSignalingDocs = async (matchId: string) => {
    try {
      await setDoc(doc(db, 'matches', matchId, 'rtcSignal', 'data'), {
        clearedAt: new Date().toISOString()
      });
      // Delete old ICE candidates
      const [snapA, snapB] = await Promise.all([
        getDocs(collection(db, 'matches', matchId, 'iceCandidates_A')),
        getDocs(collection(db, 'matches', matchId, 'iceCandidates_B'))
      ]);
      await Promise.all([
        ...snapA.docs.map(d => deleteDoc(d.ref)),
        ...snapB.docs.map(d => deleteDoc(d.ref))
      ]);
    } catch (e) {
      // Non-critical
    }
  };

  // ── CALLER: create offer → Firestore → listen for answer ──────────────────

  const startCall = useCallback(async (matchId: string) => {
    if (!matchId) { console.error('[WebRTC] startCall: no matchId'); return; }
    if (peerRef.current) { console.warn('[WebRTC] startCall: already active'); return; }

    console.log('[WebRTC] startCall →', matchId);
    setIsInitializing(true);

    try {
      // 1. Clear stale signaling data
      await cleanSignalingDocs(matchId);

      // 2. Local media
      const stream = await acquireLocalStream();

      // 3. Create peer + add tracks
      const peer = createPeer();
      peerRef.current = peer;
      stream.getTracks().forEach(track => peer.addTrack(track, stream));

      // 4. Write ICE candidates to _A as they come
      const callerCandidatesRef = collection(db, 'matches', matchId, 'iceCandidates_A');
      peer.onicecandidate = async ({ candidate }) => {
        if (candidate) {
          await addDoc(callerCandidatesRef, {
            candidate: candidate.toJSON(),
            createdAt: Date.now()
          });
        }
      };

      // 5. Create + set local offer
      const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await peer.setLocalDescription(offer);

      // 6. Write offer to Firestore
      await setDoc(doc(db, 'matches', matchId, 'rtcSignal', 'data'), {
        offer: { type: offer.type, sdp: offer.sdp },
        updatedAt: Date.now()
      }, { merge: true });

      console.log('[WebRTC] Offer written, waiting for answer...');

      // 7. Listen for answer from callee
      const unsubSignal = onSnapshot(
        doc(db, 'matches', matchId, 'rtcSignal', 'data'),
        async (snap) => {
          const data = snap.data();
          if (
            data?.answer &&
            peer.signalingState === 'have-local-offer' &&
            !peer.remoteDescription
          ) {
            console.log('[WebRTC] Answer received!');
            await peer.setRemoteDescription(new RTCSessionDescription(data.answer));
            await flushIceCandidates(peer);
          }
        }
      );
      unsubsRef.current.push(unsubSignal);

      // 8. Listen for callee's ICE candidates (_B)
      const unsubCallee = onSnapshot(
        collection(db, 'matches', matchId, 'iceCandidates_B'),
        (snap) => {
          snap.docChanges().forEach(change => {
            if (change.type === 'added') {
              safeAddIceCandidate(peer, change.doc.data().candidate);
            }
          });
        }
      );
      unsubsRef.current.push(unsubCallee);

    } catch (err) {
      console.error('[WebRTC] startCall error:', err);
      destroyPeer();
      stopLocalStream();
    } finally {
      setIsInitializing(false);
    }
  }, [onCallEnded]);

  // ── CALLEE: wait for offer → create answer → Firestore ────────────────────

  const answerCall = useCallback(async (matchId: string) => {
    if (!matchId) { console.error('[WebRTC] answerCall: no matchId'); return; }
    if (peerRef.current) { console.warn('[WebRTC] answerCall: already active'); return; }

    console.log('[WebRTC] answerCall →', matchId);
    setIsInitializing(true);

    try {
      // 1. Local media first (so it's ready while we wait for offer)
      const stream = await acquireLocalStream();

      // 2. Create peer + add tracks immediately
      const peer = createPeer();
      peerRef.current = peer;
      stream.getTracks().forEach(track => peer.addTrack(track, stream));

      // 3. Write ICE candidates to _B as they come
      const calleeCandidatesRef = collection(db, 'matches', matchId, 'iceCandidates_B');
      peer.onicecandidate = async ({ candidate }) => {
        if (candidate) {
          await addDoc(calleeCandidatesRef, {
            candidate: candidate.toJSON(),
            createdAt: Date.now()
          });
        }
      };

      // 4. Listen for caller's ICE candidates (_A)
      const unsubCaller = onSnapshot(
        collection(db, 'matches', matchId, 'iceCandidates_A'),
        (snap) => {
          snap.docChanges().forEach(change => {
            if (change.type === 'added') {
              safeAddIceCandidate(peer, change.doc.data().candidate);
            }
          });
        }
      );
      unsubsRef.current.push(unsubCaller);

      // 5. LISTEN for offer (onSnapshot handles race condition — fires immediately if already there)
      let answered = false;
      const unsubOffer = onSnapshot(
        doc(db, 'matches', matchId, 'rtcSignal', 'data'),
        async (snap) => {
          const data = snap.data();
          if (!data?.offer || answered) return;
          if (peer.signalingState !== 'stable') return;

          console.log('[WebRTC] Offer received, creating answer...');
          answered = true;

          try {
            await peer.setRemoteDescription(new RTCSessionDescription(data.offer));
            await flushIceCandidates(peer);

            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);

            // Write answer
            await setDoc(doc(db, 'matches', matchId, 'rtcSignal', 'data'), {
              answer: { type: answer.type, sdp: answer.sdp },
              updatedAt: Date.now()
            }, { merge: true });

            console.log('[WebRTC] Answer written!');
          } catch (answerErr) {
            console.error('[WebRTC] Answer creation error:', answerErr);
            answered = false;
          }
        }
      );
      unsubsRef.current.push(unsubOffer);

    } catch (err) {
      console.error('[WebRTC] answerCall error:', err);
      destroyPeer();
      stopLocalStream();
    } finally {
      setIsInitializing(false);
    }
  }, [onCallEnded]);

  // ── End call ───────────────────────────────────────────────────────────────

  const endCall = useCallback(async (matchId: string) => {
    cleanup();
    if (matchId) {
      try {
        await updateDoc(doc(db, 'matches', matchId), {
          gmeetStatus: 'completed',
          updatedAt: new Date().toISOString()
        });
      } catch (e) { /* ignore */ }
    }
    onCallEnded?.();
  }, [cleanup, onCallEnded]);

  // ── Toggle controls ────────────────────────────────────────────────────────

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
    setIsMuted(m => !m);
  }, []);

  const toggleVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
    setIsVideoOff(v => !v);
  }, []);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────

  useEffect(() => () => cleanup(), [cleanup]);

  return {
    localVideoRef,
    remoteVideoRef,
    isMuted,
    isVideoOff,
    isLocalReady,
    isRemoteReady,
    connectionState,
    isInitializing,
    toggleMute,
    toggleVideo,
    startCall,
    answerCall,
    endCall
  };
}
