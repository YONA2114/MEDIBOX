import React from 'react';
import {
  LayoutDashboard,
  Pill,
  Boxes,
  HeartPulse,
  Calendar,
  History,
  Activity,
  Cpu,
  ShieldCheck,
  Settings,
  Sliders,
  Sparkles,
  PhoneCall,
  CheckSquare,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenSimulator: () => void;
  onOpenVoiceLive?: () => void;
  onOpenMedSearch?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentView, 
  onNavigate, 
  onOpenSimulator,
  onOpenVoiceLive,
  onOpenMedSearch
}) => {
  const { adherenceStats, device, emergencyContact } = useMediBox();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'medicines', label: 'My Medicines', icon: Pill, count: adherenceStats.lowStockCount > 0 ? adherenceStats.lowStockCount : undefined, countWarning: true },
    { id: 'inventory', label: 'Inventory & Stock', icon: Boxes },
    { id: 'supplements', label: 'Supplements', icon: HeartPulse },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'calendar', label: 'Google Calendar', icon: Calendar },
    { id: 'tasks', label: 'Google Tasks', icon: CheckSquare },
    { id: 'history', label: 'Medication History', icon: History },
    { id: 'analytics', label: 'Adherence Analytics', icon: Activity },
    { id: 'device', label: 'MediBox (ESP32)', icon: Cpu },
    { id: 'caregiver', label: 'Caregiver Portal', icon: ShieldCheck },
    { id: 'accessibility', label: 'Accessibility', icon: Sliders },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-60 bg-[#080d1a] border-r border-slate-800/60 p-3 shrink-0 justify-between min-h-[calc(100vh-53px)]">
      <div className="space-y-4">
        {/* Navigation list */}
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors group focus-visible:ring-1 focus-visible:ring-cyan-400 ${
                  isActive
                    ? 'bg-slate-900/90 text-cyan-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  <span className="whitespace-nowrap">{item.label}</span>
                </div>
                {item.count !== undefined && (
                  <span className="text-[10px] font-mono font-medium text-amber-400">
                    {item.count} low
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* AI Features Hub */}
        <div className="pt-2 border-t border-slate-800/60 space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-3 block">
            Clinical AI
          </span>
          {onOpenVoiceLive && (
            <button
              onClick={onOpenVoiceLive}
              className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium text-cyan-300 hover:bg-slate-900/60 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span>Voice Live (3.8-live)</span>
            </button>
          )}
          {onOpenMedSearch && (
            <button
              onClick={onOpenMedSearch}
              className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-900/60 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
              <span>Drug Search (Google)</span>
            </button>
          )}
        </div>

        {/* Hackathon Simulation Quick Launcher - clean understated card */}
        <div className="p-3 bg-slate-900/50 border border-slate-800/80 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Hardware Test
            </span>
            <span className="text-[10px] font-mono text-cyan-400">ESP32</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Simulate IR drop sensor, lid tamper, or BLE packets.
          </p>
          <button
            onClick={onOpenSimulator}
            className="w-full py-1.5 px-2.5 text-[11px] font-medium bg-slate-800 hover:bg-slate-750 text-cyan-300 border border-slate-700/80 rounded-lg transition-colors text-center"
          >
            Launch Simulator
          </button>
        </div>
      </div>

      {/* Emergency & Doctor quick link bottom card */}
      <div className="pt-3 border-t border-slate-800/60 space-y-1.5">
        {emergencyContact && emergencyContact.phone && (
          <a
            href={`tel:${emergencyContact.phone.replace(/[^0-9+]/g, '')}`}
            className="w-full flex items-center justify-between px-3 py-2 text-xs text-rose-300 hover:text-rose-200 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/15 rounded-lg transition-colors"
          >
            <div className="flex items-center gap-2 truncate">
              <PhoneCall className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="truncate">Emergency ({emergencyContact.name.split(' ')[0]})</span>
            </div>
            <span className="text-[10px] text-rose-400 font-mono shrink-0">Call</span>
          </a>
        )}
        <div className="px-1 text-[10px] text-slate-400 flex items-center justify-between">
          <span>MediBox IoT Platform</span>
          <span className="font-mono text-slate-400">v2.4.1</span>
        </div>
      </div>
    </aside>
  );
};
