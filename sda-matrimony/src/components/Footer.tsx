import React, { useState } from 'react';
import { Heart, Send, Shield, Globe, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 3000);
    }
  };

  return (
    <footer className="w-full glass-footer mt-auto pt-16 pb-12 z-10 relative">
      <div className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-4 gap-8 mb-16">
        {/* Brand Column */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sda-blue to-sda-purple flex items-center justify-center text-white shadow-sm">
              <Heart className="w-4 h-4 fill-white" />
            </div>
            <span className="font-sans text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sda-blue to-sda-purple">
              Single Pro Matrimony
            </span>
          </div>
          <p className="font-sans text-sm text-slate-500 leading-relaxed">
            Where Faith Meets Forever. We are dedicated to connecting faithful Seventh-day Adventist hearts across the globe with shared values and sound spiritual alignment.
          </p>
          <div className="flex gap-3">
            <span className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-sda-blue hover:accent-gradient-bg hover:text-white hover:border-transparent transition-all cursor-pointer shadow-sm">
              <Shield className="w-4 h-4" />
            </span>
            <span className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-sda-blue hover:accent-gradient-bg hover:text-white hover:border-transparent transition-all cursor-pointer shadow-sm">
              <Globe className="w-4 h-4" />
            </span>
            <span className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-sda-blue hover:accent-gradient-bg hover:text-white hover:border-transparent transition-all cursor-pointer shadow-sm">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Company Links */}
        <div>
          <h4 className="font-sans font-bold text-slate-900 tracking-wider text-xs uppercase mb-6">Company</h4>
          <ul className="space-y-3.5">
            <li>
              <Link to="/" className="text-sm text-slate-600 hover:text-sda-blue transition-colors">About Us</Link>
            </li>
            <li>
              <Link to="/matches" className="text-sm text-slate-600 hover:text-sda-blue transition-colors">Membership</Link>
            </li>
            <li>
              <a href="#about-section" className="text-sm text-slate-600 hover:text-sda-blue transition-colors">Adventist Mission</a>
            </li>
          </ul>
        </div>

        {/* Support Links */}
        <div>
          <h4 className="font-sans font-bold text-slate-900 tracking-wider text-xs uppercase mb-6">Support</h4>
          <ul className="space-y-3.5">
            <li>
              <Link to="/help" className="text-sm text-slate-600 hover:text-sda-blue transition-colors">Help Center &amp; FAQ</Link>
            </li>
            <li>
              <Link to="/help" className="text-sm text-slate-600 hover:text-sda-blue transition-colors">Sabbath Guidelines</Link>
            </li>
            <li>
              <Link to="/help" className="text-sm text-slate-600 hover:text-sda-blue transition-colors">Privacy Policy</Link>
            </li>
            <li>
              <Link to="/help" className="text-sm text-slate-600 hover:text-sda-blue transition-colors">Terms of Service</Link>
            </li>
          </ul>
        </div>

        {/* Stay Blessed Newsletter */}
        <div>
          <h4 className="font-sans font-bold text-slate-900 tracking-wider text-xs uppercase mb-6">Stay Blessed</h4>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
            Join our mailing list for spiritual devotionals, relationship tips, and local church community updates.
          </p>
          <form onSubmit={handleSubscribe} className="relative flex items-center">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={subscribed ? "Thank you!" : "Your email address"}
              disabled={subscribed}
              className="w-full bg-white border border-slate-200 rounded-full py-3.5 pl-5 pr-12 text-xs focus:outline-none focus:ring-2 focus:ring-sda-blue/20 focus:border-sda-blue transition-all"
              required
            />
            <button
              type="submit"
              disabled={subscribed}
              className="absolute right-1.5 w-9 h-9 bg-sda-blue text-white rounded-full flex items-center justify-center shadow-md hover:accent-gradient-bg hover:scale-105 active:scale-95 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
          {subscribed && (
            <p className="text-[10px] text-emerald-600 mt-2 font-semibold">✓ Subscribed successfully!</p>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 md:px-12 pt-8 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4 text-center">
        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} Single Pro Matrimony. Dedicated to the Seventh-day Adventist church community.
        </p>
        <p className="text-xs text-slate-400 flex items-center gap-1 justify-center">
          Made with <Heart className="w-3.5 h-3.5 fill-sda-purple text-sda-purple" /> for faith-centered unions.
        </p>
      </div>
    </footer>
  );
};
