import React, { useState } from 'react';
import {
  LayoutDashboard,
  Cpu,
  Pill,
  Boxes,
  History,
  MoreHorizontal,
  X,
  HeartPulse,
  Calendar,
  Activity,
  ShieldCheck,
  Sliders,
  Settings,
  Sparkles,
  PhoneCall,
  CheckSquare,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';

interface MobileNavProps {
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenSimulator: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ currentView, onNavigate, onOpenSimulator }) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const { emergencyContact } = useMediBox();

  const primaryItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'device', label: 'MediBox', icon: Cpu },
    { id: 'medicines', label: 'Meds', icon: Pill },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'history', label: 'History', icon: History },
  ];

  const moreItems = [
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'calendar', label: 'Google Calendar', icon: Calendar },
    { id: 'tasks', label: 'Google Tasks', icon: CheckSquare },
    { id: 'analytics', label: 'Analytics', icon: Activity },
    { id: 'supplements', label: 'Supplements', icon: HeartPulse },
    { id: 'caregiver', label: 'Caregiver', icon: ShieldCheck },
    { id: 'accessibility', label: 'Accessibility', icon: Sliders },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Bottom Navigation Bar */}
      <nav 
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#080d1a]/95 backdrop-blur-md border-t border-slate-800/80 pb-[env(safe-area-inset-bottom)] px-2"
      >
        <div className="flex items-center justify-around h-14 max-w-lg mx-auto">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setShowMoreMenu(false);
                  onNavigate(item.id);
                }}
                className={`touch-target flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
                  isActive ? 'text-cyan-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 mb-0.5 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span className="text-[10px] whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          {/* More Menu Trigger */}
          <button
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            className={`touch-target flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
              showMoreMenu ? 'text-cyan-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
            aria-label="More navigation options"
          >
            <MoreHorizontal className="w-4 h-4 mb-0.5" />
            <span className="text-[10px] whitespace-nowrap">More</span>
          </button>
        </div>
      </nav>

      {/* More Options Modal / Sheet */}
      {showMoreMenu && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center p-0">
          <div className="w-full max-w-lg bg-[#0b101e] border-t border-slate-800 rounded-t-2xl p-5 shadow-2xl space-y-3.5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">More Navigation</span>
              <button
                onClick={() => setShowMoreMenu(false)}
                className="touch-target p-1.5 text-slate-400 hover:text-white rounded-lg"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setShowMoreMenu(false);
                      onNavigate(item.id);
                    }}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors min-h-[44px] ${
                      isActive
                        ? 'bg-slate-900 border-slate-750 text-cyan-300 font-medium'
                        : 'bg-slate-900/40 border-slate-800/80 text-slate-300 hover:bg-slate-850'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-xs whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-2">
              <button
                onClick={() => {
                  setShowMoreMenu(false);
                  onOpenSimulator();
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 p-2.5 bg-slate-900 hover:bg-slate-850 text-cyan-300 border border-slate-800 rounded-xl text-xs font-medium"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Open Hackathon Device Simulator</span>
              </button>

              {emergencyContact && emergencyContact.phone && (
                <a
                  href={`tel:${emergencyContact.phone.replace(/[^0-9+]/g, '')}`}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 p-2.5 bg-rose-500/10 hover:bg-rose-500/15 text-rose-300 border border-rose-500/20 rounded-xl text-xs font-medium transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-rose-400" />
                  <span>Call Emergency Contact</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
