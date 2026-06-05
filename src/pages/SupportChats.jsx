import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Send,
  MessageSquare,
  User,
  MapPin,
  BadgeCheck,
  Smile,
  ExternalLink,
  Sparkles,
  BookOpen,
  ArrowLeft,
  Image,
  Loader2,
  CheckCheck,
  Bell
} from "lucide-react";
import { DatabaseService } from "../services/DatabaseService";

const SupportChats = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [chatSummaries, setChatSummaries] = useState({}); // { [userId]: chatSummaryDoc }
  const [messages, setMessages] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [inputText, setInputText] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [sendStatus, setSendStatus] = useState(null); // 'sending' | 'sent' | 'error'
  const [sendToast, setSendToast] = useState(null); // { type: 'success'|'error', msg: string }
  const [incomingToast, setIncomingToast] = useState(null); // { userName, msgText, userId }

  const displayUserValue = (value) => {
    return value !== undefined && value !== null && value !== "" ? value : "Not provided";
  };

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const summarySubsRef = useRef({}); // tracks per-user summary subscriptions
  const prevUnreadRef = useRef({}); // tracks previous unread counts for notification
  const sendToastTimerRef = useRef(null);
  const incomingToastTimerRef = useRef(null);
  const isInitialLoadRef = useRef(true);

  // Quick replies for matrimony admins
  const quickReplies = [
    "Hello! How can I assist you with your profile today?",
    "We are currently reviewing your government ID. It will be verified shortly.",
    "Please upload a clearer image of your government ID so we can approve it.",
    "Your matches are based on denomination & location filters. Let's expand them!",
    "Your profile has been approved! Happy searching on Single Pro."
  ];

  // Quick emojis
  const quickEmojis = ["😊", "👍", "❤️", "🙏", "⛪", "✨"];

  // Helper: show a send toast and auto-dismiss
  const showSendToast = (type, msg) => {
    if (sendToastTimerRef.current) clearTimeout(sendToastTimerRef.current);
    setSendToast({ type, msg });
    sendToastTimerRef.current = setTimeout(() => setSendToast(null), 3500);
  };

  // Helper: show incoming message toast
  const showIncomingToast = (userName, msgText, userId) => {
    if (incomingToastTimerRef.current) clearTimeout(incomingToastTimerRef.current);
    setIncomingToast({ userName, msgText, userId });
    incomingToastTimerRef.current = setTimeout(() => setIncomingToast(null), 5000);
  };

  // Subscribe to per-user chat summary docs when users load
  const subscribeToUserSummary = useCallback((user) => {
    const uid = user.uid || user.id;
    if (!uid || summarySubsRef.current[uid]) return; // already subscribed

    const unsub = DatabaseService.subscribeUserChatSummary(uid, (summary) => {
      setChatSummaries(prev => {
        const prevSummary = prev[uid];
        const newCount = summary?.adminReceivedCount || 0;
        const prevCount = prevSummary?.adminReceivedCount || 0;

        // Detect new incoming user message for notification
        if (!isInitialLoadRef.current && newCount > prevCount && summary?.lastMessageSenderId !== "admin") {
          const userName = user.fullName || user.name || "A user";
          const msgText = summary?.lastMessageText || "Sent a message";
          showIncomingToast(userName, msgText, uid);
        }

        return { ...prev, [uid]: summary };
      });
    });

    summarySubsRef.current[uid] = unsub;
  }, []);

  useEffect(() => {
    // 1. Fetch users
    DatabaseService.getUsers().then((list) => {
      const activeUsers = Array.isArray(list)
        ? list.filter(u => u && (u.uid || u.id) && u.status !== "banned")
        : [];
      setUsers(activeUsers);

      // Subscribe to each user's chat summary individually
      // (more reliable than a collection-level query)
      activeUsers.forEach(subscribeToUserSummary);

      // Mark initial load complete after a short delay
      setTimeout(() => { isInitialLoadRef.current = false; }, 1500);

      // Auto-select first user with messages, or just first user
      if (activeUsers.length > 0) {
        setSelectedUser(activeUsers[0]);
      }
    });

    return () => {
      // Unsubscribe all per-user summary subscriptions
      Object.values(summarySubsRef.current).forEach(unsub => {
        if (typeof unsub === "function") unsub();
      });
      summarySubsRef.current = {};

      if (sendToastTimerRef.current) clearTimeout(sendToastTimerRef.current);
      if (incomingToastTimerRef.current) clearTimeout(incomingToastTimerRef.current);
    };
  }, [subscribeToUserSummary]);

  // Subscribe to the active chat's messages
  useEffect(() => {
    if (!selectedUser || (!selectedUser.uid && !selectedUser.id)) return;
    const uId = selectedUser.uid || selectedUser.id;

    const unsubscribe = DatabaseService.subscribeMessages(uId, (msgs) => {
      const sorted = Array.isArray(msgs)
        ? [...msgs].sort((a, b) => {
            const dateA = parseDate(a.timestamp);
            const dateB = parseDate(b.timestamp);
            return dateA - dateB;
          })
        : [];
      setMessages(sorted);

      // Reset admin's unread count for this chat
      DatabaseService.resetAdminReceivedCount(uId).catch(err => {
        console.warn("Failed to reset admin received count:", err);
      });
    });

    return () => unsubscribe();
  }, [selectedUser]);

  // Auto-scroll to bottom of chat arena
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => { setFilePreview(reader.result); };
    reader.readAsDataURL(file);
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if ((!inputText.trim() && !selectedFile) || !selectedUser) return;

    const textToSend = inputText.trim();
    const fileToSend = selectedFile;

    // Optimistic: clear input immediately
    setInputText("");
    setSelectedFile(null);
    setFilePreview("");
    setSendStatus("sending");

    try {
      let imageUrl = null;
      const targetUid = selectedUser.uid || selectedUser.id;
      if (fileToSend) {
        setUploadingFile(true);
        imageUrl = await DatabaseService.uploadChatImage(targetUid, fileToSend);
      }
      await DatabaseService.sendMessage(targetUid, textToSend, "admin", imageUrl);
      setSendStatus("sent");
      showSendToast("success", "Message sent ✓");
    } catch (err) {
      console.error("Error sending message:", err);
      setSendStatus("error");
      showSendToast("error", "Failed to send: " + (err.message || "Permission denied"));
      // Restore the text so admin can retry
      setInputText(textToSend);
    } finally {
      setUploadingFile(false);
      setTimeout(() => setSendStatus(null), 1500);
    }
  };

  const handleQuickReplyClick = (reply) => {
    setInputText(reply);
    setShowQuickReplies(false);
  };

  const handleEmojiClick = (emoji) => {
    setInputText(prev => prev + emoji);
  };

  // Helper: Robustly parse Firestore Timestamp or ISO string to JS Date
  const parseDate = (val) => {
    if (!val) return new Date();
    if (typeof val.toDate === "function") return val.toDate();
    if (val.seconds !== undefined) return new Date(val.seconds * 1000);
    const parsed = new Date(val);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  };

  // Helper: Get chat summary for a user
  const getUserSummary = (uid) => chatSummaries[uid] || null;

  // Helper: Get unread count from individual chat summary
  const getUnreadCount = (uid) => {
    const s = getUserSummary(uid);
    return s ? (s.adminReceivedCount || 0) : 0;
  };

  // Helper: Get latest message details from individual chat summary
  const getLatestMessageDetails = (uid) => {
    const s = getUserSummary(uid);
    if (s && s.lastMessageText) {
      return {
        text: s.lastMessageText,
        timestamp: s.lastMessageTimestamp,
        senderId: s.lastMessageSenderId
      };
    }
    return { text: "No messages yet", timestamp: null, senderId: null };
  };

  // Helper: Render profile avatar or colorful initials
  const renderAvatar = (user, sizeClass = "h-11 w-11") => {
    if (!user) return null;
    const photo = user.profilePhoto || user.photoURL;
    const name = (user.fullName || user.name || "User").trim();

    if (photo) {
      return (
        <img
          src={photo}
          alt={name}
          className={`${sizeClass} rounded-full object-cover border-2 ${user.verifiedBadge ? "border-emerald-400" : "border-pink-300/60"}`}
        />
      );
    }

    const initials = name
      .split(/\s+/)
      .map(n => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?";

    const gradients = [
      "from-pink-550 to-rose-500",
      "from-purple-500 to-indigo-500",
      "from-blue-500 to-sky-500",
      "from-emerald-500 to-teal-500",
      "from-amber-500 to-orange-500",
      "from-fuchsia-500 to-pink-600"
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const gradient = gradients[Math.abs(hash) % gradients.length];

    return (
      <div className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold text-xs border-2 ${user.verifiedBadge ? "border-emerald-400" : "border-pink-300/60"} shadow-sm`}>
        {initials}
      </div>
    );
  };

  // Helper: Format timestamp nicely
  const formatTime = (val) => {
    if (!val) return "";
    try {
      const date = parseDate(val);
      if (!date || date.getTime() === 0) return "";
      const now = new Date();
      const diffMs = now - date;
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays > 0) {
        if (diffDays === 1) return "Yesterday";
        if (diffDays < 7) {
          return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][date.getDay()];
        }
        return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      }
      const hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      return `${hours % 12 || 12}:${minutes} ${ampm}`;
    } catch (e) { return ""; }
  };

  const formatMessageTime = (val) => {
    if (!val) return "";
    try {
      const date = parseDate(val);
      if (!date || date.getTime() === 0) return "";
      const hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      return `${hours % 12 || 12}:${minutes} ${ampm}`;
    } catch (e) { return ""; }
  };

  // Filter users based on search query
  const filteredUsers = users.filter(user => {
    const fullName = user?.fullName || user?.name || "";
    const denomination = user?.denomination || "";
    const search = searchTerm.toLowerCase();
    return fullName.toLowerCase().includes(search) || denomination.toLowerCase().includes(search);
  });

  // Sort users: unread chats first, then by latest message timestamp
  const sortedUsers = [...filteredUsers].sort((a, b) => {
    const uidA = a?.uid || a?.id || "";
    const uidB = b?.uid || b?.id || "";

    const unreadA = getUnreadCount(uidA);
    const unreadB = getUnreadCount(uidB);
    if (unreadA !== unreadB) return unreadB - unreadA;

    const latestA = getLatestMessageDetails(uidA).timestamp;
    const latestB = getLatestMessageDetails(uidB).timestamp;
    if (!latestA && !latestB) return 0;
    if (!latestA) return 1;
    if (!latestB) return -1;

    return parseDate(latestB) - parseDate(latestA);
  });

  return (
    <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden p-4 md:p-6 gap-4 md:gap-6">

      {/* ─── TOAST NOTIFICATIONS ─── */}
      
      {/* Send status toast */}
      <AnimatePresence>
        {sendToast && (
          <motion.div
            key="send-toast"
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none"
          >
            <div className={`px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold text-white backdrop-blur-md ${
              sendToast.type === "success"
                ? "bg-emerald-500/90 border border-emerald-400/30"
                : "bg-rose-500/90 border border-rose-400/30"
            }`}>
              {sendToast.type === "success"
                ? <CheckCheck className="w-4 h-4" />
                : <span>⚠</span>
              }
              {sendToast.msg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Incoming user message toast */}
      <AnimatePresence>
        {incomingToast && (
          <motion.div
            key="incoming-toast"
            initial={{ opacity: 0, x: 80, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="fixed top-5 right-5 z-[9999] max-w-sm w-full pointer-events-none"
          >
            <div
              onClick={() => {
                const user = users.find(u => (u.uid || u.id) === incomingToast.userId);
                if (user) setSelectedUser(user);
                setIncomingToast(null);
              }}
              className="pointer-events-auto bg-slate-900/97 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl flex gap-3 items-start cursor-pointer hover:bg-slate-800 transition-all"
            >
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-pink-500 to-blue-600 text-white flex-shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse flex-shrink-0" />
                  <span className="text-[10px] font-bold text-pink-400 uppercase tracking-wider">New Message</span>
                </div>
                <h4 className="text-xs font-bold text-white truncate">{incomingToast.userName}</h4>
                <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-normal">{incomingToast.msgText}</p>
                <span className="text-[9px] text-slate-500 font-medium block mt-1.5 uppercase tracking-wider">Click to open chat →</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setIncomingToast(null); }}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-500 hover:text-white transition-colors flex-shrink-0 text-xs"
              >✕</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT PANEL: Chat rooms list */}
      <div className={`glass-panel flex w-full md:w-96 flex-col rounded-[32px] overflow-hidden border border-white/20 ${selectedUser ? 'hidden md:flex' : 'flex'}`}>

        {/* Search header */}
        <div className="p-4 border-b border-blue-500/10">
          <h3 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200 mb-3 px-1">
            Support Desk
          </h3>
          <div className="relative">
            <input
              type="text"
              placeholder="Search candidates or denomination..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-2xl bg-white/40 dark:bg-slate-900/40 border border-blue-300/30 focus:border-pink-500/50 focus:outline-none py-2.5 pl-10 pr-4 text-xs dark:text-slate-100 transition-all shadow-inner"
            />
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          </div>
        </div>

        {/* Rooms Scroll List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sortedUsers.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No candidates match your search.
            </div>
          ) : (
            sortedUsers.map((user) => {
              const uId = user.uid || user.id || "unknown";
              const latestMsg = getLatestMessageDetails(uId);
              const unread = getUnreadCount(uId);
              const isActive = (selectedUser?.uid || selectedUser?.id) === uId;

              return (
                <button
                  key={uId}
                  onClick={() => setSelectedUser(user)}
                  className={`w-full flex items-center gap-3.5 p-3 rounded-2xl transition-all duration-200 text-left cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-r from-pink-500/10 to-blue-500/10 border-l-4 border-pink-500 shadow-xs"
                      : unread > 0
                        ? "bg-pink-500/5 border-l-2 border-pink-400/50 hover:bg-pink-500/10"
                        : "hover:bg-blue-500/5"
                  }`}
                >
                  {/* User Profile Avatar */}
                  <div className="relative flex-shrink-0">
                    {renderAvatar(user, "h-11 w-11")}
                    {user.verifiedBadge && (
                      <span className="absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-white border-2 border-white dark:border-slate-950">
                        <BadgeCheck className="h-2.5 w-2.5 fill-current" />
                      </span>
                    )}
                    {/* Unread dot for avatar */}
                    {unread > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-pink-500 text-[9px] font-bold text-white shadow-sm animate-pulse">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </div>

                  {/* Profile Name & Text preview */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <h4 className={`font-display font-bold text-xs truncate ${unread > 0 ? "text-slate-900 dark:text-white" : "text-slate-800 dark:text-slate-200"}`}>
                        {user.fullName || user.name || "User"}
                      </h4>
                      {latestMsg.timestamp && (
                        <span className="text-[10px] text-slate-400 flex-shrink-0 ml-1">
                          {formatTime(latestMsg.timestamp)}
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-400 truncate mb-0.5">
                      {displayUserValue(user.denomination)} • {displayUserValue(user.profession || user.occupation)}
                    </p>

                    <p className={`text-[11px] truncate ${
                      isActive
                        ? "text-pink-600 dark:text-pink-400 font-medium"
                        : unread > 0
                          ? "text-slate-800 dark:text-slate-100 font-semibold"
                          : latestMsg.senderId === "admin"
                            ? "text-slate-400"
                            : "text-slate-600 dark:text-slate-300"
                    }`}>
                      {latestMsg.senderId === "admin" && "You: "}{latestMsg.text}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Chat conversation window */}
      <div className={`flex-1 glass-panel flex flex-col rounded-[32px] overflow-hidden border border-white/20 ${selectedUser ? 'flex' : 'hidden md:flex'}`}>
        <AnimatePresence mode="wait">
          {selectedUser ? (
            <motion.div
              key={selectedUser.uid || selectedUser.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col h-full w-full"
            >
              {/* Active User Header */}
              <div className="flex items-center justify-between p-4 border-b border-blue-500/10 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  {/* Back button on mobile */}
                  <motion.button
                    whileHover={{ scale: 1.05, x: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedUser(null)}
                    className="flex md:hidden h-9 w-9 items-center justify-center rounded-xl bg-blue-500/5 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 border border-blue-500/20 cursor-pointer"
                    title="Back to List"
                  >
                    <ArrowLeft size={16} />
                  </motion.button>

                  {renderAvatar(selectedUser, "h-12 w-12")}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100">
                        {selectedUser.fullName || selectedUser.name || "User"}
                      </h3>
                      {selectedUser.verifiedBadge && (
                        <BadgeCheck className="h-4 w-4 text-emerald-500 fill-emerald-500/10" />
                      )}
                      <span className="text-[10px] rounded-full px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold">
                        {displayUserValue(selectedUser.denomination)}
                      </span>
                      {selectedUser.status === "pending" && (
                        <span className="text-[10px] rounded-full px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold">
                          Pending Approval
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {displayUserValue(selectedUser.location)}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        {displayUserValue(selectedUser.profession || selectedUser.occupation)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Header Action Button */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/profile/${selectedUser.uid || selectedUser.id}`, { state: { from: "/chats" } })}
                  className="flex items-center gap-1.5 rounded-xl border border-pink-500/35 hover:bg-pink-500/5 text-pink-600 dark:text-pink-400 font-bold px-3 py-2 text-xs shadow-xs transition-all cursor-pointer"
                >
                  <User size={13} />
                  <span>View Profile</span>
                  <ExternalLink size={11} />
                </motion.button>
              </div>

              {/* Chat messages stream */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-white/10 dark:bg-slate-950/10">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <MessageSquare className="h-12 w-12 text-blue-200 dark:text-blue-900/50 mb-3" />
                    <p className="text-xs">No support messages yet with {selectedUser.fullName || selectedUser.name}.</p>
                    <p className="text-[10px] text-slate-500 mt-1">Send a message below to start helping them.</p>
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {messages.map((msg, i) => {
                      const isAdmin = msg.senderId === "admin";

                      const prevMsg = i > 0 ? messages[i - 1] : null;
                      const dateCurr = parseDate(msg.timestamp);
                      const datePrev = prevMsg ? parseDate(prevMsg.timestamp) : null;

                      let showDateSeparator = false;
                      let dateSeparatorText = "";

                      if (dateCurr && dateCurr.getTime() !== 0) {
                        const dayCurr = new Date(dateCurr.getFullYear(), dateCurr.getMonth(), dateCurr.getDate()).getTime();
                        const dayPrev = datePrev && datePrev.getTime() !== 0
                          ? new Date(datePrev.getFullYear(), datePrev.getMonth(), datePrev.getDate()).getTime()
                          : 0;

                        if (dayCurr !== dayPrev) {
                          showDateSeparator = true;
                          const today = new Date();
                          const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
                          if (dayCurr === todayDay) dateSeparatorText = "Today";
                          else if (dayCurr === todayDay - 86400000) dateSeparatorText = "Yesterday";
                          else dateSeparatorText = dateCurr.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                        }
                      }

                      return (
                        <React.Fragment key={msg.id || i}>
                          {showDateSeparator && (
                            <div className="flex justify-center my-4">
                              <span className="text-[10px] bg-blue-500/10 dark:bg-slate-800/80 text-blue-600 dark:text-blue-300 px-3.5 py-1.5 rounded-full font-bold shadow-xs backdrop-blur-xs">
                                {dateSeparatorText}
                              </span>
                            </div>
                          )}
                          <motion.div
                            initial={{ opacity: 0, y: 15, scale: 0.92 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ type: "spring", stiffness: 350, damping: 25 }}
                            className={`flex w-full ${isAdmin ? "justify-end" : "justify-start"}`}
                          >
                            <div className="max-w-[70%] space-y-1">
                              <div className={`p-3 rounded-2xl text-xs leading-relaxed shadow-sm transition-all duration-200 overflow-hidden ${
                                isAdmin
                                  ? "bg-gradient-to-r from-pink-500 to-blue-600 text-white rounded-br-none"
                                  : "glass-card text-slate-800 dark:text-slate-200 rounded-bl-none border border-white/20 bg-white/60 dark:bg-slate-900/60"
                              }`}>
                                {msg.imageUrl && (
                                  <img
                                    src={msg.imageUrl}
                                    alt="Chat attachment"
                                    className="max-w-xs max-h-60 rounded-xl mb-1.5 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                    onClick={() => window.open(msg.imageUrl, "_blank")}
                                  />
                                )}
                                {msg.text && <p className="px-1">{msg.text}</p>}
                              </div>
                              <div className={`text-[9px] text-slate-400 px-1 flex items-center gap-1 ${isAdmin ? "justify-end" : "justify-start"}`}>
                                {formatMessageTime(msg.timestamp)}
                                {isAdmin && <CheckCheck className="w-3 h-3 text-blue-400" />}
                              </div>
                            </div>
                          </motion.div>
                        </React.Fragment>
                      );
                    })}
                  </AnimatePresence>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Footer text field area */}
              <div className="p-4 border-t border-blue-500/10 bg-white/25 dark:bg-slate-900/25 relative">

                {/* Quick Emoji selection bar */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-1.5">
                    {quickEmojis.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleEmojiClick(emoji)}
                        className="hover:scale-125 hover:bg-blue-500/10 p-1.5 rounded-lg text-xs transition-all duration-150 cursor-pointer"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>

                  {/* Quick Replies Toggle */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowQuickReplies(!showQuickReplies)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/15 transition-all cursor-pointer"
                    >
                      <Smile size={13} />
                      Quick Replies
                    </button>

                    <AnimatePresence>
                      {showQuickReplies && (
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute right-0 bottom-10 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-blue-300/30 dark:border-blue-900/40 p-3 shadow-xl z-50 space-y-1 backdrop-blur-lg"
                        >
                          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1.5">
                            Select Template
                          </h5>
                          {quickReplies.map((reply, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => handleQuickReplyClick(reply)}
                              className="w-full text-left p-2 rounded-xl text-[11px] text-slate-700 dark:text-slate-300 hover:bg-pink-500/10 hover:text-pink-600 dark:hover:text-pink-400 transition-all truncate cursor-pointer"
                            >
                              {reply}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Attachment Preview Panel */}
                {filePreview && (
                  <div className="absolute bottom-20 left-4 bg-white/95 dark:bg-slate-900/95 border border-blue-300/30 dark:border-blue-900/40 p-2.5 rounded-2xl shadow-xl flex items-center gap-3 z-50 backdrop-blur-md">
                    <img src={filePreview} alt="Upload preview" className="h-14 w-14 object-cover rounded-xl border border-white/20" />
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-700 dark:text-slate-350 font-bold truncate max-w-[120px]">{selectedFile?.name}</span>
                      <button
                        type="button"
                        onClick={() => { setSelectedFile(null); setFilePreview(""); }}
                        className="text-[10px] text-red-500 font-bold hover:underline text-left mt-0.5 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                {/* Form Input Bar */}
                <form onSubmit={handleSendMessage} className="flex gap-3 items-center">
                  {/* Hidden File Input */}
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {/* Attachment Icon Button */}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFile}
                    className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/10 hover:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-300/20 cursor-pointer flex-shrink-0 disabled:opacity-50"
                    title="Attach Image"
                  >
                    <Image size={17} />
                  </motion.button>

                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={
                      uploadingFile
                        ? "Uploading image..."
                        : sendStatus === "sending"
                          ? "Sending..."
                          : `Message ${selectedUser.fullName || selectedUser.name || "User"}...`
                    }
                    disabled={uploadingFile || sendStatus === "sending"}
                    className="flex-1 rounded-2xl bg-white/50 dark:bg-slate-950/40 border border-blue-300/30 focus:border-pink-500/50 focus:outline-none py-3 px-4 text-xs dark:text-slate-100 transition-all shadow-inner disabled:opacity-60"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(null);
                      }
                    }}
                  />

                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={uploadingFile || sendStatus === "sending" || (!inputText.trim() && !selectedFile)}
                    className={`rounded-2xl text-white font-bold p-3 text-xs shadow-md transition-all flex items-center justify-center cursor-pointer min-w-[48px] disabled:opacity-50 ${
                      sendStatus === "sent"
                        ? "bg-emerald-500"
                        : sendStatus === "error"
                          ? "bg-rose-500"
                          : "bg-gradient-to-r from-pink-500 to-blue-600"
                    }`}
                  >
                    {uploadingFile || sendStatus === "sending" ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : sendStatus === "sent" ? (
                      <CheckCheck size={15} />
                    ) : (
                      <Send size={15} />
                    )}
                  </motion.button>
                </form>
              </div>

            </motion.div>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-slate-400">
              <MessageSquare className="h-16 w-16 text-blue-300 dark:text-blue-900/50 mb-3 animate-[pulse_3s_ease-in-out_infinite]" />
              <h3 className="font-display font-bold text-base text-gradient">Support Chat Desk</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs text-center leading-relaxed">
                Choose a candidate from the left pane to view their chat history or send live assistance.
              </p>
            </div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default SupportChats;
