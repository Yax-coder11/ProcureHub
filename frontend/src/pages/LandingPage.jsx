import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

function LandingPage() {
  // Set page title
  useEffect(() => {
    document.title = 'ProcureHub';
  }, []);

  return (
    <div className="bg-[#0B0B0C] text-white min-h-screen h-screen w-full relative font-sans overflow-hidden select-none">
      {/* Custom Styles Injector */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in-up {
          animation: fadeInUp 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-fade-in {
          animation: fadeIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        
        /* Glassmorphism Styles */
        .glass-navbar {
          background: rgba(11, 11, 12, 0.15) !important;
          backdrop-filter: blur(12px) !important;
          -webkit-backdrop-filter: blur(12px) !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.04) !important;
        }
        .glass-btn {
          background: rgba(255, 255, 255, 0.05) !important;
          color: white !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          backdrop-filter: blur(8px) !important;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }
        .glass-btn:hover {
          background: rgba(255, 255, 255, 0.12) !important;
          transform: scale(1.03) !important;
          border-color: rgba(255, 255, 255, 0.25) !important;
        }
        .glass-btn-primary {
          background: #3977FE !important;
          color: white !important;
          border: 1px solid rgba(255, 255, 255, 0.08) !important;
          box-shadow: 0 4px 15px -5px rgba(57, 119, 254, 0.3) !important;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }
        .glass-btn-primary:hover {
          background: #2E67E6 !important;
          transform: scale(1.03) !important;
          box-shadow: 0 8px 20px -5px rgba(57, 119, 254, 0.5) !important;
        }
        .brand-link {
          color: #3977FE !important;
          transition: color 0.2s ease-in-out !important;
        }
        .brand-link:hover {
          color: #5A94FF !important;
        }
        .text-glow {
          text-shadow: 0 0 40px rgba(255, 255, 255, 0.08);
        }
      `}} />

      {/* FIXED FULL-SCREEN VIDEO BACKGROUND */}
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute top-0 left-0 w-full h-full object-cover filter brightness-[0.62] contrast-[1.02]"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        >
          <source src="/Truck_hauling_container_on_highway_202608071548.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        {/* Subtle Dark Overlay */}
        <div className="absolute inset-0 bg-black/40 z-10" />
      </div>

      {/* CORE CONTAINER (No vertical scrolling, full height flex layout) */}
      <div className="relative z-20 h-full w-full flex flex-col justify-between px-6 sm:px-12 md:px-20 py-8">
        
        {/* NAVBAR */}
        <nav className="w-full max-w-7xl mx-auto flex items-center justify-between py-4 animate-fade-in z-30">
          {/* Logo */}
          <div className="flex items-center">
            <img
              src="/images/ChatGPT%20Image%20Aug%205,%202026,%2005_18_23%20PM.png"
              alt="ProcureHub Logo"
              className="h-11 w-auto object-contain"
            />
          </div>

          {/* Navigation Actions */}
          <div className="flex items-center gap-6">
            {/* <Link 
              to="/login"
              className="text-sm font-medium brand-link text-decoration-none"
            >
              Login
            </Link> */}
            <Link 
              to="/login"
              className="group inline-flex items-center gap-1 text-xs uppercase tracking-wider font-bold glass-btn-primary px-5 py-2.5 rounded-lg text-decoration-none text-center"
            >
              Get Started
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
        </nav>

        {/* HERO CONTENT AREA (Positioned near lower-left) */}
        <main className="flex-grow flex items-end pb-16 sm:pb-24 max-w-7xl mx-auto w-full">
          <div className="max-w-[550px] text-left animate-fade-in-up">
            {/* Headline: 80-90px on desktop */}
            <h1 className="text-glow text-5xl md:text-[80px] lg:text-[85px] font-black leading-[1.05] tracking-tight text-white mb-6">
              Smarter Procurement.<br />
              Faster Decisions.
            </h1>
            
            {/* Supporting text: 20-22px */}
            <p className="text-lg md:text-[21px] font-normal text-slate-300/90 leading-relaxed mb-10 max-w-lg">
              Centralize purchasing, inventory, and supplier management in one modern ERP.
            </p>

            {/* Primary CTA Button */}
            <div>
              <Link 
                to="/login"
                className="group inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-bold glass-btn-primary px-8 py-4 rounded-xl text-decoration-none"
              >
                Get Started
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </div>
          </div>
        </main>

        {/* CLEAN HORIZONTAL FOOTER */}
        <footer className="w-full max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between py-6 border-t border-white/5 text-[11px] text-slate-500 animate-fade-in z-30">
          <span>© {new Date().getFullYear()} ProcureHub. All rights reserved.</span>
          <a 
            href="mailto:support@procurehub.com" 
            className="brand-link text-decoration-none"
          >
            support@procurehub.com
          </a>
        </footer>

      </div>

    </div>
  );
}

export default LandingPage;
