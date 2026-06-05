import React, { useState, useEffect, useRef } from 'react';
import { HelpCircle, ShieldAlert, Heart, Calendar, FileText, CheckCircle, MessageSquare, Send, User, Sparkles, Loader2, Image, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, onSnapshot, addDoc, doc, setDoc, increment, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useLocation } from 'react-router-dom';
import { auth, db, storage } from '../firebase';
import { useApp } from '../context/AppContext';
import { parseDate, getDateSeparatorText } from '../utils/dateUtils';

export const HelpPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'faq' | 'chat'>('faq');
  const [activeFAQ, setActiveFAQ] = useState<number | null>(null);

  // Chat Support states
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Image attachment states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { currentUser, resetSupportUnreadCount } = useApp();

  const faqs = [
    {
      q: 'Why a Seventh-day Adventist dedicated matrimony site?',
      a: 'We understand that shared theological viewpoints, biblical standards, and dietary guidelines (such as vegetarian or vegan diets) are vital to a peaceful, lifetime Adventist covenant. This platform filters candidates specifically configured to align on these shared standards.'
    },
    {
      q: 'What is the profile validation process?',
      a: 'To guarantee the safety and sacred nature of our directory, our administrative coordinators execute manual identity confirmations and request church membership details before profiles are published.'
    },
    {
      q: 'Can I search for partners in other world divisions?',
      a: 'Yes, absolutely. During your step-by-step registration wizard, you are asked whether you desire local division matches or also global division candidates. You can filter by any world division.'
    },
    {
      q: 'Is my matching information kept confidential?',
      a: 'We strictly protect database parameters. We do not sell user credentials, and your contact info (email/phone) is only shared with another member after you approve their matchmaking proposal.'
    },
    {
      q: 'What should we do on the Sabbath hours?',
      a: 'As Sabbath keepers, we encourage our community to pause relationship searches and engage in deep prayer, group bible study, or localized mission visits with companions.'
    }
  ];  // Check location state for deep-linked tab selection
  const location = useLocation();
  useEffect(() => {
    if (location.state?.tab === 'chat') {
      setActiveTab('chat');
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Subscribe to live chat support
  useEffect(() => {
    if (!currentUser?.uid || activeTab !== 'chat') return;
    const q = query(
      collection(db, "chats", currentUser.uid, "messages"),
      orderBy("timestamp", "asc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const list: any[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      // Sort strictly chronologically
      list.sort((a, b) => parseDate(a.timestamp).getTime() - parseDate(b.timestamp).getTime());
      setMessages(list);
    }, (error) => {
      console.warn("Failed to subscribe to live support chat:", error);
    });
    return () => unsub();
  }, [currentUser?.uid, activeTab]);

  // Reset unread count for support chat
  useEffect(() => {
    if (activeTab === 'chat' && currentUser?.uid) {
      resetSupportUnreadCount();
    }
  }, [activeTab, messages, currentUser?.uid, resetSupportUnreadCount]);

  // Auto scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setFilePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !selectedFile) || !currentUser?.uid) return;

    setSending(true);
    try {
      const msgText = inputText.trim();
      const fileToSend = selectedFile;

      setInputText('');
      setSelectedFile(null);
      setFilePreview('');

      let imageUrl = null;
      if (fileToSend) {
        const storageRef = ref(storage, `chats/${currentUser.uid}/${Date.now()}_${fileToSend.name}`);
        const uploadResult = await uploadBytes(storageRef, fileToSend);
        imageUrl = await getDownloadURL(uploadResult.ref);
      }

      // 1. Update summary doc FIRST so parent exists (prevents Firebase Rules get() error)
      const chatRef = doc(db, "chats", currentUser.uid);
      await setDoc(chatRef, {
        userId: currentUser.uid,
        participants: [currentUser.uid, 'admin'],
        lastMessageText: imageUrl ? "📷 Image" : msgText,
        lastMessageSenderId: currentUser.uid,
        lastMessageTimestamp: serverTimestamp(),
        adminReceivedCount: increment(1),
        userReceivedCount: increment(0)
      }, { merge: true });

      // 2. Add message to subcollection
      const msgRef = collection(db, "chats", currentUser.uid, "messages");
      const messageData: any = {
        senderId: currentUser.uid,
        text: msgText,
        timestamp: serverTimestamp()
      };
      if (imageUrl) {
        messageData.imageUrl = imageUrl;
      }
      await addDoc(msgRef, messageData);
    } catch (err: any) {
      console.error("Failed to send support message:", err);
      alert(`Failed to send support message. Error: ${err.message}`);
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="bg-transparent min-h-[calc(100vh-80px)] py-16 px-6 font-sans relative z-10">
      <div className="max-w-4xl mx-auto space-y-12">
        
        {/* Help Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-sda-blue/10 text-sda-blue rounded-full text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" /> Support Sanctuary
          </div>
          <h1 className="font-serif text-3xl md:text-5xl text-slate-900 font-extrabold leading-tight">
            How Can We Assist <span className="accent-gradient-text italic font-normal">Your Walk?</span>
          </h1>
          <p className="text-sm md:text-base text-slate-500 max-w-xl mx-auto">
            Find answers to standard theological, membership, and administrative matchmaking questions about SDA Matrimony.
          </p>
        </div>

        {/* Tab Switcher: FAQ vs Live Chat */}
        <div className="flex border-b border-slate-200 bg-white/40 p-1 rounded-2xl max-w-md mx-auto">
          <button
            onClick={() => setActiveTab('faq')}
            className={`flex-1 py-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'faq'
                ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow-md'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Frequently Asked Questions</span>
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow-md'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Live Chat Support</span>
          </button>
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'faq' ? (
            <motion.div
              key="faq"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="glass-card rounded-[32px] p-6 md:p-10 shadow-xl space-y-4 bg-white/70 border border-white/40"
            >
              <h2 className="font-serif text-xl font-bold text-slate-900 mb-6 border-b border-white/20 pb-3">Frequently Prayed Questions</h2>
              
              <div className="space-y-4">
                {faqs.map((faq, idx) => {
                  const isOpen = activeFAQ === idx;
                  return (
                    <div
                      key={idx}
                      className="border-b border-slate-100 last:border-none pb-4 last:pb-0"
                    >
                      <button
                        onClick={() => setActiveFAQ(isOpen ? null : idx)}
                        className="w-full text-left font-sans font-bold text-slate-800 hover:text-sda-blue text-sm md:text-base flex justify-between items-center py-2 transition-colors focus:outline-none cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        <span className="text-sda-purple font-serif text-lg">{isOpen ? '−' : '+'}</span>
                      </button>
                      
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="text-slate-500 text-xs md:text-sm leading-relaxed mt-2 pl-1"
                        >
                          {faq.a}
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="glass-card rounded-[32px] p-6 md:p-8 shadow-xl space-y-4 bg-white/80 border border-slate-100 flex flex-col h-[550px]"
            >
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center flex-wrap gap-2">
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-800 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-sda-blue animate-pulse" />
                    <span>Administrative Support Sanctuary</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Live Counsel & Guidance Console</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-500 font-semibold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 shrink-0">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                  <span>Support Team Online</span>
                </div>
              </div>

              {/* Chat message history box */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-4 scrollbar-thin">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
                    <div className="w-14 h-14 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
                      <MessageSquare className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">No Messages Yet</h4>
                      <p className="text-slate-500 text-xs mt-1 max-w-xs leading-relaxed">
                        Type your inquiry regarding profile approval, ID verification, or matchmaking recommendations below to start chatting with an admin.
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((msg, i) => {
                    const isAdminMsg = msg.senderId === 'admin';
                    
                    const prevMsg = i > 0 ? messages[i - 1] : null;
                    const dateCurr = parseDate(msg.timestamp);
                    const datePrev = prevMsg ? parseDate(prevMsg.timestamp) : null;
                    
                    let showDateSeparator = false;
                    if (dateCurr) {
                      const dayCurr = new Date(dateCurr.getFullYear(), dateCurr.getMonth(), dateCurr.getDate()).getTime();
                      const dayPrev = datePrev ? new Date(datePrev.getFullYear(), datePrev.getMonth(), datePrev.getDate()).getTime() : 0;
                      if (dayCurr !== dayPrev) {
                        showDateSeparator = true;
                      }
                    }

                    return (
                      <React.Fragment key={msg.id || i}>
                        {showDateSeparator && (
                          <div className="flex justify-center my-4">
                            <span className="text-[10px] bg-sda-blue/10 text-sda-blue px-3 py-1 rounded-full font-bold shadow-xs">
                              {getDateSeparatorText(dateCurr)}
                            </span>
                          </div>
                        )}
                        <div
                          className={`flex gap-3 max-w-[85%] ${isAdminMsg ? 'mr-auto' : 'ml-auto flex-row-reverse'} message-bubble-animate`}
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold shadow-xs ${
                            isAdminMsg 
                              ? 'bg-gradient-to-br from-sda-blue to-sda-purple text-white' 
                              : 'bg-[#D7E2FF] text-[#004896]'
                          }`}>
                            {isAdminMsg ? <Sparkles className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                          </div>
                          <div className="space-y-1">
                            <div className={`p-3.5 rounded-2xl text-xs font-medium leading-relaxed ${
                              isAdminMsg
                                ? 'bg-slate-100 border border-slate-200 text-slate-850 rounded-tl-none'
                                : 'bg-[#004896] text-white rounded-tr-none'
                            }`}>
                              <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                              {msg.imageUrl && (
                                <div className="mt-2 rounded-xl overflow-hidden max-w-sm max-h-48 border border-white/10">
                                  <img src={msg.imageUrl} alt="Uploaded attachment" className="object-cover w-full h-full" />
                                </div>
                              )}
                            </div>
                            <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wider text-right px-1">
                              {msg.timestamp ? parseDate(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Form Box */}
              <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                {filePreview && (
                  <div className="relative inline-block self-start p-1 bg-slate-100 rounded-xl border border-slate-200">
                    <img src={filePreview} alt="Preview" className="w-20 h-20 object-cover rounded-lg" />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setFilePreview('');
                      }}
                      className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white rounded-full p-0.5 hover:bg-rose-600 transition-colors shadow-sm cursor-pointer flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
                
                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sending}
                    className="w-12 h-12 border border-slate-200 text-slate-500 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Image className="w-5 h-5" />
                  </button>
                  
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type your message to matchmaking support..."
                    disabled={sending}
                    className="flex-grow bg-slate-50 border border-slate-200 focus:bg-white focus:border-sda-blue rounded-xl py-3 px-4 text-xs font-medium outline-none focus:ring-2 focus:ring-sda-blue/10 transition-all font-sans"
                  />
                  <button
                    type="submit"
                    disabled={(!inputText.trim() && !selectedFile) || sending}
                    className="w-12 h-12 bg-gradient-to-br from-sda-blue to-sda-purple disabled:from-slate-100 disabled:to-slate-150 text-white disabled:text-slate-405 rounded-xl flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-[1.03] active:scale-[0.98] shrink-0 cursor-pointer"
                  >
                    {sending ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <Send className="w-4 h-4" />}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Resource block cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card hover:bg-white/45 p-6 rounded-2xl flex flex-col items-center text-center space-y-3 shadow-sm transition-all">
            <ShieldAlert className="w-6 h-6 text-sda-purple" />
            <h4 className="font-bold text-slate-800 text-sm">Security Standards</h4>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              We employ strict profiling filters to make sure SDA members browse securely.
            </p>
          </div>
          <div className="glass-card hover:bg-white/45 p-6 rounded-2xl flex flex-col items-center text-center space-y-3 shadow-sm transition-all">
            <Heart className="w-6 h-6 text-sda-blue fill-sda-blue" />
            <h4 className="font-bold text-slate-800 text-sm">Covenant Marriage</h4>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Counsel and devotionals resources are available upon matching.
            </p>
          </div>
          <div className="glass-card hover:bg-white/45 p-6 rounded-2xl flex flex-col items-center text-center space-y-3 shadow-sm transition-all">
            <Calendar className="w-6 h-6 text-teal-600" />
            <h4 className="font-bold text-slate-800 text-sm">Sabbath Sanctuary</h4>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Service requests are temporarily muted on Sabbath to focus on prayer.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
