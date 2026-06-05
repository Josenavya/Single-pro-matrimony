import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Heart, ShieldCheck, Sparkles, Handshake, Quote, ArrowRight, Star, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

export const LandingPage: React.FC = () => {
  const { currentUser } = useApp();
  const navigate = useNavigate();

  const handleMatchesClick = () => {
    navigate('/matches');
  };

  return (
    <div className="bg-transparent min-h-screen flex flex-col font-sans relative overflow-hidden">
      {/* Hero Section */}
      <section className="relative py-12 md:py-24 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Content Column */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-8 z-10"
          >
            <div className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-sda-blue/10 text-sda-blue rounded-full">
              <Sparkles className="w-4 h-4 fill-sda-blue" />
              <span className="font-sans font-bold text-xs uppercase tracking-widest">A Faith-Centered Community</span>
            </div>

            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-slate-900 font-extrabold leading-tight">
              Where Faith Meets <span className="accent-gradient-text italic font-normal">Forever</span>
            </h1>

            <p className="font-sans text-lg text-slate-600 max-w-lg leading-relaxed">
              Built on trust, prayer, and lifelong commitment. SDA Matrimony connects Ninth and Seventh-day Adventists worldwide in their journey toward a blessed, God-centered union.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to={currentUser ? "/matches" : "/register"}
                className="accent-gradient-bg text-white px-8 py-4 rounded-full font-bold text-sm shadow-xl shadow-sda-purple/20 hover:shadow-sda-purple/30 hover:scale-105 active:scale-95 transition-all text-center"
              >
                Register Free Now
              </Link>
              <button
                onClick={handleMatchesClick}
                className="border-2 border-sda-blue text-sda-blue bg-white hover:bg-sda-blue/5 px-8 py-4 rounded-full font-bold text-sm hover:scale-105 active:scale-95 transition-all outline-none"
              >
                Explore Matches
              </button>
            </div>

            {/* Trust Signals */}
            <div className="flex items-center gap-6 pt-4">
              <div className="flex -space-x-3.5">
                <img
                  alt="Verified Member"
                  className="w-10 h-10 rounded-full border-2 border-white object-cover shadow"
                  src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=100"
                />
                <img
                  alt="Verified Member"
                  className="w-10 h-10 rounded-full border-2 border-white object-cover shadow"
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100"
                />
                <img
                  alt="Verified Member"
                  className="w-10 h-10 rounded-full border-2 border-white object-cover shadow"
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100"
                />
              </div>
              <p className="text-xs text-slate-500 font-sans">
                <span className="font-extrabold text-slate-900 border-b border-sda-purple/40 pb-0.5">10,000+</span> matches made through deep prayer &amp; faith.
              </p>
            </div>
          </motion.div>

          {/* Right Visual Image Column */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="relative lg:block"
          >
            <div className="relative w-full aspect-[4/5] md:w-[450px] md:h-[560px] mx-auto rounded-[40px] overflow-hidden shadow-2xl z-0 border border-white">
              <img
                alt="SDA Couple on Wedding Day"
                className="w-full h-full object-cover"
                src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=600"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-sda-blue/40 via-transparent to-transparent"></div>
            </div>

            {/* Floating Glassmorphism Badge 1 */}
            <div className="absolute -top-6 left-2 md:-left-6 glass-card p-4.5 rounded-2xl floating z-20 flex items-center gap-3.5">
              <div className="bg-sda-blue text-white p-2.5 rounded-xl shadow-md shadow-sda-blue/25">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-sans font-bold text-xs text-slate-800">Verified Profiles</p>
                <p className="text-[10px] text-slate-500 font-sans">100% Manual Identity Check</p>
              </div>
            </div>

            {/* Floating Glassmorphism Badge 2 */}
            <div className="absolute bottom-12 -right-2 md:-right-8 glass-card p-4.5 rounded-2xl floating z-20 flex items-center gap-3.5" style={{ animationDelay: '1.8s' }}>
              <div className="bg-sda-purple text-white p-2.5 rounded-xl shadow-md shadow-sda-purple/25">
                <Heart className="w-5 h-5 fill-white" />
              </div>
              <div>
                <p className="font-sans font-bold text-xs text-slate-800">Active Members</p>
                <p className="text-[10px] text-slate-500 font-sans">Adventist Singles Globally</p>
              </div>
            </div>

            {/* Background Blur Ambient Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] accent-gradient-bg opacity-[0.06] rounded-full blur-[100px] -z-10"></div>
          </motion.div>
          
        </div>
      </section>

      {/* Why Choose Us Features Section */}
      <section id="features-section" className="py-20 bg-transparent relative z-10">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          
          <div className="text-center mb-16 space-y-4">
            <h2 className="font-serif text-3xl md:text-4xl text-slate-900 font-bold">Why Choose SDA Matrimony?</h2>
            <p className="font-sans text-sm md:text-base text-slate-500 max-w-2xl mx-auto">
              We provide a secure, spiritual sanctuary engineered specifically for Seventh-day Adventists to discover lifelong companions who share the same doctrine and values.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature card 1 */}
            <div className="glass-card hover:bg-white/45 p-8 rounded-[32px] hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col items-start">
              <div className="w-14 h-14 rounded-2xl bg-sda-purple/10 text-sda-purple flex items-center justify-center mb-6 shadow-sm">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="font-sans font-bold text-lg text-slate-900 mb-3">AI-Powered Matchmaking</h3>
              <p className="font-sans text-sm text-slate-500 leading-relaxed">
                Advanced algorithms engineered to analyze lifestyle compatibility, conference ties, diet preference (vegetarian/vegan), and religious values unique to the Adventist standard.
              </p>
            </div>

            {/* Feature card 2 */}
            <div className="glass-card hover:bg-white/45 p-8 rounded-[32px] hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col items-start">
              <div className="w-14 h-14 rounded-2xl bg-sda-blue/10 text-sda-blue flex items-center justify-center mb-6 shadow-sm">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="font-sans font-bold text-lg text-slate-900 mb-3">Verified Profiles Only</h3>
              <p className="font-sans text-sm text-slate-500 leading-relaxed">
                Every member profile undergoes strict validation and pastoral references matching to secure security and sacred community standards. No anonymous entries or spam.
              </p>
            </div>

            {/* Feature card 3 */}
            <div className="glass-card hover:bg-white/45 p-8 rounded-[32px] hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col items-start">
              <div className="w-14 h-14 rounded-2xl bg-teal-500/10 text-teal-600 flex items-center justify-center mb-6 shadow-sm">
                <Handshake className="w-7 h-7" />
              </div>
              <h3 className="font-sans font-bold text-lg text-slate-900 mb-3">Trust-Based Compatibility</h3>
              <p className="font-sans text-sm text-slate-500 leading-relaxed">
                We foster marriages based on long-term goals, shared Sabbath commitment, baptism values, family type, and ministry goals to pave paths for blessed families.
              </p>
            </div>
          </div>

        </div>
      </section>


      {/* Call to Action Banner Section */}
      <section className="py-20 bg-transparent relative z-10">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="accent-gradient-bg rounded-[48px] p-8 md:p-20 text-center text-white relative overflow-hidden shadow-2xl">
            {/* Decorative white semi-transparent vector circles */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
            
            <div className="relative z-10 space-y-8 max-w-3xl mx-auto">
              <h2 className="font-serif text-3xl md:text-5xl font-extrabold leading-tight">
                Start Your Faith-Centered Journey Today
              </h2>
              <p className="font-sans text-sm md:text-lg text-white/90 leading-relaxed">
                Join thousands of Seventh-day Adventist faithful singles who have prayerfully matched. Trust the process, pray for companion guidance, and take a leap of faith.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Link
                  to="/register"
                  className="bg-white text-sda-blue font-bold text-sm px-10 py-5 rounded-full shadow-lg hover:shadow-2xl hover:scale-105 active:scale-95 transition-all text-center"
                >
                  Create Free Account
                </Link>
                <Link
                  to="/help"
                  className="border-2 border-white text-white font-extrabold text-sm px-10 py-5 rounded-full hover:bg-white/10 active:scale-95 transition-all text-center"
                >
                  Learn How it Works
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sabbath / Scripture Focus Indicator */}
      <section className="py-8 bg-white/30 backdrop-blur-md border-t border-white/20 relative z-10">
        <div className="max-w-7xl mx-auto px-6 text-center text-xs text-slate-500 italic flex justify-center items-center gap-2">
          <CheckCircle className="w-4 h-4 text-sda-blue shrink-0" />
          <span>"Therefore a man shall leave his father and mother and hold fast to his wife, and they shall become one flesh." — Genesis 2:24</span>
        </div>
      </section>
    </div>
  );
};
