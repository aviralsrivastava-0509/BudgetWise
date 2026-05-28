import React, { useState, useEffect } from "react";
import { Wallet, Sparkles, Smartphone, CheckCircle, Settings, User } from "lucide-react";
import { Profile } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface NavbarProps {
  currentProfile: Profile;
  isPro: boolean;
  onTogglePro: () => void;
  onOpenSettings: () => void;
}

export default function Navbar({
  currentProfile,
  isPro,
  onTogglePro,
  onOpenSettings
}: NavbarProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [installedSuccess, setInstalledSuccess] = useState(false);

  // Monitor beforeinstallprompt event for PWA installation UI
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Check if running as standalone/PWA
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstallable(false);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`Install choice outcome: ${outcome}`);
    if (outcome === "accepted") {
      setIsInstallable(false);
      setInstalledSuccess(true);
      setTimeout(() => setInstalledSuccess(false), 5000);
    }
    setDeferredPrompt(null);
  };

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-900/90 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
        
        {/* Branding */}
        <div className="flex items-center gap-2">
          <div className="relative flex h-8.5 w-8.5 items-center justify-center rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 text-white shadow-md shadow-purple-600/20">
            <Wallet className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="font-sans text-lg font-bold tracking-tight text-white">
              Budget<span className="text-purple-400">Wise</span>
            </span>
          </div>
        </div>

        {/* Right Nav Utilities */}
        <div className="flex items-center gap-2.5 md:gap-3">
          
          {/* PWA Home Install Option */}
          <AnimatePresence>
            {isInstallable && (
              <motion.button
                id="pwa-install-btn"
                onClick={handleInstallClick}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center gap-1.5 rounded-lg bg-purple-750 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-750 hover:to-indigo-750 px-3 py-1.5 text-xs font-semibold text-white transition focus:outline-none cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Add App</span>
              </motion.button>
            )}
            {installedSuccess && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-950/35 text-emerald-400 border border-emerald-900 px-2.5 py-1.5 text-xs font-medium"
              >
                <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                <span>Installed!</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Settings Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer focus:outline-none"
            title="Account Settings"
            id="navbar-settings-trigger"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline text-xs font-semibold font-sans">Settings & Profile</span>
          </button>

          {/* User Profile Info Indicator (Non-swappable click trigger - triggers settings instead) */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-1.5 pr-2.5 text-left transition hover:bg-slate-800 cursor-pointer focus:outline-none"
            title="Edit Profile Settings"
          >
            <img
              src={currentProfile.avatar}
              alt={currentProfile.name}
              className="h-7 w-7 rounded-md bg-slate-900 object-cover shadow-sm border border-slate-800"
              referrerPolicy="no-referrer"
            />
            <div className="hidden text-xs md:block text-left">
              <p className="font-semibold text-slate-200 leading-tight">
                {currentProfile.name}
              </p>
              <p className="text-[10px] font-medium text-slate-500">
                Setup: ({currentProfile.currency})
              </p>
            </div>
          </button>

        </div>
      </div>
    </nav>
  );
}
