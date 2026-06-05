import { useEffect, useRef, useState, useCallback } from "react";
import { doc, setDoc, onSnapshot, collection, addDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun3.l.google.com:19302" },
  { urls: "stun:stun4.l.google.com:19302" },
  {
    urls: "turn:openrelay.metered.ca:80",
    username: "openrelayproject",
    credential: "openrelayproject"
  },
  {
    urls: "turn:openrelay.metered.ca:443",
    username: "openrelayproject",
    credential: "openrelayproject"
  },
  {
    urls: "turns:openrelay.metered.ca:443",
    username: "openrelayproject",
    credential: "openrelayproject"
  }
];

export function useWebRTC(onCallEnded) {
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const iceCandidateBuffer = useRef([]);
  const unsubsRef = useRef([]);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isLocalReady, setIsLocalReady] = useState(false);
  const [isRemoteReady, setIsRemoteReady] = useState(false);
  const [connectionState, setConnectionState] = useState("idle");
  const [isInitializing, setIsInitializing] = useState(false);

  const stopAllUnsubs = () => {
    unsubsRef.current.forEach((unsubscribe) => unsubscribe());
    unsubsRef.current = [];
  };

  const stopLocalStream = () => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    setIsLocalReady(false);
  };

  const destroyPeer = () => {
    const peer = peerRef.current;
    if (!peer) return;
    peer.ontrack = null;
    peer.onicecandidate = null;
    peer.onconnectionstatechange = null;
    peer.onsignalingstatechange = null;
    peer.close();
    peerRef.current = null;
    setConnectionState("idle");
    setIsRemoteReady(false);
  };

  const cleanup = useCallback(() => {
    stopAllUnsubs();
    destroyPeer();
    stopLocalStream();
    iceCandidateBuffer.current = [];
  }, []);

  const attachLocalStream = (stream) => {
    if (!localVideoRef.current) {
      setTimeout(() => attachLocalStream(stream), 100);
      return;
    }
    localVideoRef.current.srcObject = stream;
    localVideoRef.current.muted = true;
    localVideoRef.current.play().catch(() => {});
  };

  const attachRemoteStream = (stream) => {
    if (!remoteVideoRef.current) {
      setTimeout(() => attachRemoteStream(stream), 100);
      return;
    }
    remoteVideoRef.current.srcObject = stream;
    remoteVideoRef.current.muted = false;
    remoteVideoRef.current.play().catch((err) => {
      console.warn("[WebRTC] remote video play failed:", err);
    });
  };

  const acquireLocalStream = async () => {
    if (localStreamRef.current) return localStreamRef.current;

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: "user"
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000
      }
    });

    localStreamRef.current = stream;
    attachLocalStream(stream);
    setIsLocalReady(true);
    return stream;
  };

  const createPeer = () => {
    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    peer.onconnectionstatechange = () => {
      setConnectionState(peer.connectionState);
      if (
        peer.connectionState === "disconnected" ||
        peer.connectionState === "failed" ||
        peer.connectionState === "closed"
      ) {
        onCallEnded?.();
      }
    };

    peer.oniceconnectionstatechange = () => {
      setConnectionState(peer.iceConnectionState);
      if (peer.iceConnectionState === "failed") {
        console.warn("[WebRTC] ICE connection failed");
      }
    };

    peer.ontrack = (event) => {
      let remoteStream = null;
      if (event.streams && event.streams.length > 0) {
        remoteStream = event.streams[0];
      } else {
        remoteStream = new MediaStream();
      }

      if (event.track) {
        remoteStream.addTrack(event.track);
      }

      setIsRemoteReady(true);
      attachRemoteStream(remoteStream);
    };

    return peer;
  };

  const flushIceCandidates = async (peer) => {
    for (const candidate of iceCandidateBuffer.current) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn("[WebRTC] buffered ICE flush error:", err);
      }
    }
    iceCandidateBuffer.current = [];
  };

  const safeAddIceCandidate = async (peer, candidateInit) => {
    if (peer.remoteDescription && peer.remoteDescription.type) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidateInit));
      } catch (err) {
        console.warn("[WebRTC] ICE error:", err);
      }
    } else {
      iceCandidateBuffer.current.push(candidateInit);
    }
  };

  const cleanSignalingDocs = async (matchId) => {
    try {
      await setDoc(doc(db, "matches", matchId, "rtcSignal", "data"), {
        clearedAt: new Date().toISOString()
      });

      const [snapA, snapB] = await Promise.all([
        getDocs(collection(db, "matches", matchId, "iceCandidates_A")),
        getDocs(collection(db, "matches", matchId, "iceCandidates_B"))
      ]);

      await Promise.all([
        ...snapA.docs.map((docSnap) => deleteDoc(docSnap.ref)),
        ...snapB.docs.map((docSnap) => deleteDoc(docSnap.ref))
      ]);
    } catch (err) {
      console.warn("[WebRTC] clean signaling error:", err);
    }
  };

  const startCall = useCallback(
    async (matchId) => {
      if (!matchId) {
        console.error("[WebRTC] startCall: no matchId");
        return;
      }
      if (peerRef.current) {
        console.warn("[WebRTC] startCall: already active");
        return;
      }

      setIsInitializing(true);
      try {
        await cleanSignalingDocs(matchId);
        const stream = await acquireLocalStream();
        const peer = createPeer();
        peerRef.current = peer;

        stream.getTracks().forEach((track) => peer.addTrack(track, stream));

        const callerCandidatesRef = collection(db, "matches", matchId, "iceCandidates_A");
        peer.onicecandidate = async ({ candidate }) => {
          if (candidate) {
            await addDoc(callerCandidatesRef, {
              candidate: candidate.toJSON(),
              createdAt: Date.now()
            });
          }
        };

        const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
        await peer.setLocalDescription(offer);

        await setDoc(
          doc(db, "matches", matchId, "rtcSignal", "data"),
          {
            offer: { type: offer.type, sdp: offer.sdp },
            updatedAt: Date.now()
          },
          { merge: true }
        );

        const unsubSignal = onSnapshot(doc(db, "matches", matchId, "rtcSignal", "data"), async (snap) => {
          const data = snap.data();
          if (
            data?.answer &&
            peer.signalingState === "have-local-offer" &&
            !peer.remoteDescription
          ) {
            await peer.setRemoteDescription(new RTCSessionDescription(data.answer));
            await flushIceCandidates(peer);
          }
        });
        unsubsRef.current.push(unsubSignal);

        const unsubCallee = onSnapshot(collection(db, "matches", matchId, "iceCandidates_B"), (snap) => {
          snap.docChanges().forEach((change) => {
            if (change.type === "added") {
              safeAddIceCandidate(peer, change.doc.data().candidate);
            }
          });
        });
        unsubsRef.current.push(unsubCallee);
      } catch (err) {
        console.error("[WebRTC] startCall error:", err);
        cleanup();
      } finally {
        setIsInitializing(false);
      }
    },
    [cleanup]
  );

  const answerCall = useCallback(
    async (matchId) => {
      if (!matchId) {
        console.error("[WebRTC] answerCall: no matchId");
        return;
      }
      if (peerRef.current) {
        console.warn("[WebRTC] answerCall: already active");
        return;
      }

      setIsInitializing(true);
      try {
        const stream = await acquireLocalStream();
        const peer = createPeer();
        peerRef.current = peer;

        stream.getTracks().forEach((track) => peer.addTrack(track, stream));

        const calleeCandidatesRef = collection(db, "matches", matchId, "iceCandidates_B");
        peer.onicecandidate = async ({ candidate }) => {
          if (candidate) {
            await addDoc(calleeCandidatesRef, {
              candidate: candidate.toJSON(),
              createdAt: Date.now()
            });
          }
        };

        const unsubCaller = onSnapshot(collection(db, "matches", matchId, "iceCandidates_A"), (snap) => {
          snap.docChanges().forEach((change) => {
            if (change.type === "added") {
              safeAddIceCandidate(peer, change.doc.data().candidate);
            }
          });
        });
        unsubsRef.current.push(unsubCaller);

        let answered = false;
        const unsubOffer = onSnapshot(doc(db, "matches", matchId, "rtcSignal", "data"), async (snap) => {
          const data = snap.data();
          if (!data?.offer || answered) return;
          answered = true;

          await peer.setRemoteDescription(new RTCSessionDescription(data.offer));
          await flushIceCandidates(peer);

          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);

          await setDoc(
            doc(db, "matches", matchId, "rtcSignal", "data"),
            {
              answer: { type: answer.type, sdp: answer.sdp },
              updatedAt: Date.now()
            },
            { merge: true }
          );
        });
        unsubsRef.current.push(unsubOffer);
      } catch (err) {
        console.error("[WebRTC] answerCall error:", err);
        cleanup();
      } finally {
        setIsInitializing(false);
      }
    },
    [cleanup]
  );

  const endCall = useCallback(
    async (matchId) => {
      cleanup();
      if (matchId) {
        try {
          await setDoc(doc(db, "matches", matchId), {
            gmeetStatus: "completed",
            updatedAt: new Date().toISOString()
          }, { merge: true });
        } catch (err) {
          console.warn("[WebRTC] failed to update ending status:", err);
        }
      }
      onCallEnded?.();
    },
    [cleanup, onCallEnded]
  );

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsMuted((prev) => !prev);
  }, []);

  const toggleVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsVideoOff((prev) => !prev);
  }, []);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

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
