import React, { useState } from 'react';
import { 
  Bell, 
  PhoneCall, 
  Volume2, 
  Wifi, 
  Bluetooth, 
  User, 
  LogOut, 
  Sliders, 
  Sparkles,
  ShieldAlert,
  ChevronDown,
  Search,
  Mic,
  RefreshCw
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { speakText } from '../../utils/accessibility';

interface NavbarProps {
  onOpenAuth: () => void;
  onOpenSimulator: () => void;
  onOpenVoiceLive?: () => void;
  onOpenMedSearch?: () => void;
  onNavigate: (view: string) => void;
  currentView: string;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onOpenAuth, 
  onOpenSimulator, 
  onOpenVoiceLive,
  onOpenMedSearch,
  onNavigate,
}) => {
  const { 
    currentUser, 
    signOut, 
    device, 
    emergencyContact, 
    notifications,
    adherenceStats,
    nextMedication,
    syncGoogleProfile,
  } = useMediBox();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleManualGoogleSync = async () => {
    setIsSyncingGoogle(true);
    try {
      await syncGoogleProfile();
    } finally {
      setIsSyncingGoogle(false);
    }
  };

  const handleReadAloudStatus = () => {
    if (nextMedication && nextMedication.medicine) {
      speakText(
        `Next medication is ${nextMedication.medicine.name}, ${nextMedication.medicine.strength}. ${nextMedication.medicine.dose}, scheduled for ${nextMedication.time}. Instructions: ${nextMedication.instructions}. Compartment ${nextMedication.compartment || 1}. Today's adherence is ${adherenceStats.adherencePercentToday} percent.`,
        currentUser?.accessibility?.speechRate || 1.0
      );
    } else {
      speakText(`All medications up to date. Today's adherence is ${adherenceStats.adherencePercentToday} percent.`);
    }
  };

  return (
    <>
      {currentUser?.role === 'caregiver' && (
        <div className="bg-amber-950/60 border-b border-amber-500/30 px-4 py-1 text-center text-xs text-amber-200 flex items-center justify-center gap-2">
          <span className="font-bold uppercase tracking-wider text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30">
            Caregiver Access
          </span>
          <span className="text-[11px] sm:text-xs">
            Viewing Patient: <strong>{currentUser?.patient_name || currentUser?.name || 'Patient'}</strong> (Granted: View Meds, Adherence, Inventory, Device · Edit: Restricted)
          </span>
        </div>
      )}
      {currentUser?.role === 'admin' && (
        <div className="bg-purple-950/60 border-b border-purple-500/30 px-4 py-1 text-center text-xs text-purple-200 flex items-center justify-center gap-2">
          <span className="font-bold uppercase tracking-wider text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded border border-purple-500/30">
            Admin Console
          </span>
          <span className="text-[11px] sm:text-xs">
            System Fleet Governance & Security Audit · Private medical records isolated under Zero-Trust ABAC
          </span>
        </div>
      )}
      <header className="sticky top-0 z-30 w-full bg-[#080d1a]/95 backdrop-blur-md border-b border-slate-800/60 px-4 sm:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <div className="flex items-center gap-4">
          <button 
            onClick={() => onNavigate(currentUser ? 'dashboard' : 'landing')} 
            className="flex items-center gap-2.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg py-1"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-extrabold text-sm tracking-tight group-hover:border-cyan-400 transition-colors">
              M
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                Medi<span className="text-cyan-400">Box</span>
                <span className="text-[10px] font-mono font-medium text-slate-400 hidden sm:inline">IoT</span>
              </span>
            </div>
          </button>

          {/* Device status indicator (quiet, unboxed clean metadata) */}
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 border-l border-slate-800/80 pl-4 py-0.5">
            <span className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${device.status === 'connected' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              <span className="font-medium text-slate-300">{device.device_id}</span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="flex items-center gap-1">
              {device.connection_type === 'wifi' ? <Wifi className="w-3 h-3 text-cyan-400" /> : <Bluetooth className="w-3 h-3 text-blue-400" />}
              <span className="uppercase text-[11px]">{device.connection_type}</span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="font-mono text-slate-300">{device.battery}%</span>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* AI Feature 1: Real-time Voice Live API trigger (gemini-3.8-live) */}
          {onOpenVoiceLive && (
            <button
              onClick={onOpenVoiceLive}
              title="Real-time Voice Conversation (gemini-3.8-live)"
              className="touch-target flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/15 border border-cyan-500/20 rounded-lg transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Mic className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="hidden sm:inline">Voice Assistant</span>
            </button>
          )}

          {/* AI Feature 2: Google Search Grounded Medication Info (gemini-3.5-flash) */}
          {onOpenMedSearch && (
            <button
              onClick={onOpenMedSearch}
              title="Search Grounded Medication Intelligence (gemini-3.5-flash)"
              className="touch-target p-2 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors border border-transparent hover:border-slate-800 flex items-center justify-center focus-visible:ring-2 focus-visible:ring-cyan-400"
              aria-label="Search drug interactions & info"
            >
              <Search className="w-4 h-4 text-cyan-400" />
            </button>
          )}

          {/* Read Aloud button (Web Speech API) */}
          <button
            onClick={handleReadAloudStatus}
            title="Read status aloud (Text-to-Speech)"
            className="touch-target p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-lg transition-colors border border-transparent hover:border-slate-800 flex items-center justify-center focus-visible:ring-2 focus-visible:ring-cyan-400"
            aria-label="Read status aloud"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          {/* Hackathon Demo Simulator Trigger */}
          <button
            onClick={onOpenSimulator}
            className="touch-target flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-850 text-cyan-300 border border-cyan-500/25 rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap"
            title="Open ESP32 Hardware Simulator"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="hidden sm:inline">Simulator</span>
            <span className="sm:hidden">Simulate</span>
          </button>

          {/* Emergency SOS Call Button */}
          {emergencyContact && emergencyContact.phone && (
            <a
              href={`tel:${emergencyContact.phone.replace(/[^0-9+]/g, '')}`}
              className="touch-target flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-rose-400 whitespace-nowrap"
              title={`Call Emergency Contact: ${emergencyContact.name}`}
            >
              <PhoneCall className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="hidden lg:inline">SOS</span>
            </a>
          )}

          {/* Notifications Button */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="touch-target relative p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-lg transition-colors border border-transparent hover:border-slate-800 flex items-center justify-center focus-visible:ring-2 focus-visible:ring-cyan-400"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cyan-400 rounded-full" />
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-[#0b101d] border border-slate-800 rounded-xl shadow-xl p-4 z-50 animate-in fade-in duration-100">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                  <span className="text-xs font-semibold text-white">Notifications</span>
                  <span className="text-[11px] text-slate-400">{notifications.length} total</span>
                </div>
                <div className="divide-y divide-slate-800/50 max-h-72 overflow-y-auto mt-1">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No new notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="py-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className={`font-medium ${n.type === 'warning' ? 'text-amber-400' : n.type === 'device' ? 'text-cyan-400' : 'text-emerald-400'}`}>
                            {n.title}
                          </span>
                          <span className="text-[10px] text-slate-500">{n.timestamp}</span>
                        </div>
                        <p className="text-slate-400 mt-0.5 text-[11px] leading-relaxed">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Account Button */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="touch-target flex items-center gap-2 pl-1.5 pr-2 py-1 text-xs text-slate-300 hover:text-white bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {currentUser.photo_url ? (
                  <img
                    src={currentUser.photo_url}
                    alt={currentUser.name}
                    className="w-5 h-5 rounded-md object-cover border border-cyan-500/40 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className={`w-5 h-5 rounded-md flex items-center justify-center font-semibold text-[11px] ${
                    currentUser.role === 'admin' 
                      ? 'bg-purple-500/20 text-purple-300' 
                      : currentUser.role === 'caregiver' 
                      ? 'bg-amber-500/20 text-amber-300' 
                      : 'bg-cyan-500/20 text-cyan-300'
                  }`}>
                    {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div className="hidden sm:flex flex-col text-left">
                  <span className="font-medium text-slate-200 text-xs leading-none">
                    {currentUser.name ? currentUser.name.split(' ')[0] : 'User'}
                  </span>
                  <span className={`text-[10px] uppercase font-mono tracking-wider font-semibold ${
                    currentUser.role === 'admin' 
                      ? 'text-purple-400' 
                      : currentUser.role === 'caregiver' 
                      ? 'text-amber-400' 
                      : 'text-cyan-400'
                  }`}>
                    {currentUser.role}
                  </span>
                </div>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-[#0b101d] border border-slate-800 rounded-xl shadow-xl p-2 z-50 animate-in fade-in duration-100">
                  <div className="px-3 py-2 border-b border-slate-800/80 flex items-start gap-2.5">
                    {currentUser.photo_url ? (
                      <img
                        src={currentUser.photo_url}
                        alt={currentUser.name}
                        className="w-10 h-10 rounded-xl object-cover border border-cyan-500/40 shrink-0 mt-0.5"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                        {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono uppercase font-semibold ${
                          currentUser.role === 'admin'
                            ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                            : currentUser.role === 'caregiver'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                        }`}>
                          Role: {currentUser.role}
                        </span>
                        {currentUser.email_verified && (
                          <span className="text-[10px] text-emerald-400 flex items-center gap-0.5">
                            ✓ Verified
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Google Profile Auto-Sync Button */}
                  <div className="pt-2 px-2 pb-1 border-b border-slate-800/60">
                    <button
                      onClick={handleManualGoogleSync}
                      disabled={isSyncingGoogle}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs text-cyan-300 hover:text-cyan-200 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/25 rounded-lg transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncingGoogle ? 'animate-spin' : ''}`} />
                        <span>{isSyncingGoogle ? 'Syncing with Google...' : 'Sync Google Account'}</span>
                      </span>
                      <span className="text-[10px] uppercase font-mono text-cyan-400/80">Cloud DB</span>
                    </button>
                  </div>

                  {/* Hackathon Demo Role Switcher */}
                  <div className="py-2 px-3 border-b border-slate-800/80 bg-slate-950/40 my-1 rounded-lg">
                    <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-semibold mb-1.5">
                      Demo Role Switcher (RBAC):
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        onClick={() => {
                          const { switchDemoRole } = (window as any).__medibox_store || {};
                          // call store switchDemoRole via hook if needed
                          setShowUserMenu(false);
                          import('../../services/store').then(m => m.store.switchDemoRole('patient'));
                        }}
                        className={`text-[10px] py-1 px-1 rounded text-center font-medium transition-colors ${
                          currentUser.role === 'patient'
                            ? 'bg-cyan-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        Patient
                      </button>
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          import('../../services/store').then(m => m.store.switchDemoRole('caregiver'));
                        }}
                        className={`text-[10px] py-1 px-1 rounded text-center font-medium transition-colors ${
                          currentUser.role === 'caregiver'
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        Caregiver
                      </button>
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          import('../../services/store').then(m => m.store.switchDemoRole('admin'));
                        }}
                        className={`text-[10px] py-1 px-1 rounded text-center font-medium transition-colors ${
                          currentUser.role === 'admin'
                            ? 'bg-purple-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        Admin
                      </button>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => { setShowUserMenu(false); onNavigate('settings'); }}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors text-left"
                    >
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>Security & Caregivers</span>
                    </button>
                    <button
                      onClick={() => { setShowUserMenu(false); onNavigate('accessibility'); }}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors text-left"
                    >
                      <Sliders className="w-3.5 h-3.5 text-slate-400" />
                      <span>Accessibility</span>
                    </button>
                    <button
                      onClick={() => { setShowUserMenu(false); onNavigate('caregiver'); }}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors text-left"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
                      <span>Caregiver Portal</span>
                    </button>
                  </div>
                  <div className="pt-1 border-t border-slate-800/80">
                    <button
                      onClick={() => { setShowUserMenu(false); signOut(); }}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="touch-target px-3.5 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors shadow-sm whitespace-nowrap"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
    </>
  );
};
