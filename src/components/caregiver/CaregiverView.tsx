import React from 'react';
import {
  ShieldCheck,
  PhoneCall,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Cpu,
  FileText,
  User,
  Heart,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';

export const CaregiverView: React.FC = () => {
  const { currentUser, medicines, medicationLogs, adherenceStats, device, emergencyContact, effectivePermissions } = useMediBox();

  const missedLogs = medicationLogs.filter((l) => l.status === 'missed');
  const lowStock = medicines.filter((m) => m.current_stock <= m.low_stock_threshold);

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Caregiver Oversight Portal</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider bg-teal-500/15 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded">
              Remote Proxy
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time compliance monitoring, missed dosage alerts, and dispenser hardware diagnostics for family members & nurses.
          </p>
        </div>

        <button
          onClick={handlePrintReport}
          className="touch-target inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 rounded-xl transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <FileText className="w-4 h-4" />
          <span>Print Clinical Report</span>
        </button>
      </div>

      {/* Caregiver Authorization Matrix (Section 6 & 7) */}
      <div className="bg-[#0e1628] border border-cyan-500/30 rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 font-mono flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Active Caregiver Delegation Permissions
          </span>
          <span className="text-[11px] text-slate-400">Granted by patient</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs pt-1">
          <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${effectivePermissions.view_medication ? 'bg-emerald-400' : 'bg-slate-600'}`} />
            <span className="text-slate-300 text-[11px]">View Meds</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${effectivePermissions.view_adherence ? 'bg-emerald-400' : 'bg-slate-600'}`} />
            <span className="text-slate-300 text-[11px]">View Adherence</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${effectivePermissions.view_inventory ? 'bg-emerald-400' : 'bg-slate-600'}`} />
            <span className="text-slate-300 text-[11px]">View Inventory</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${effectivePermissions.view_device ? 'bg-emerald-400' : 'bg-slate-600'}`} />
            <span className="text-slate-300 text-[11px]">View Device</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${effectivePermissions.edit_medication ? 'bg-amber-400' : 'bg-rose-500/50'}`} />
            <span className="text-slate-300 text-[11px]">{effectivePermissions.edit_medication ? 'Edit Meds ✓' : 'Edit Meds ✗'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${effectivePermissions.edit_inventory ? 'bg-amber-400' : 'bg-rose-500/50'}`} />
            <span className="text-slate-300 text-[11px]">{effectivePermissions.edit_inventory ? 'Edit Inv ✓' : 'Edit Inv ✗'}</span>
          </div>
        </div>
      </div>

      {/* Patient Overview Card */}
      <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-600 to-teal-500 flex items-center justify-center font-bold text-white text-xl shadow-lg shadow-cyan-500/20 shrink-0">
            {currentUser?.name.charAt(0) || 'P'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">{currentUser?.name}</h2>
              <span className="text-xs font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                Care ID: {currentUser?.caregiver_access_code || 'MB-CARE-9281'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Phone: {currentUser?.phone} · Preferred Language: {currentUser?.preferred_language}
            </p>
          </div>
        </div>

        {emergencyContact && emergencyContact.phone && (
          <a
            href={`tel:${emergencyContact.phone.replace(/[^0-9+]/g, '')}`}
            className="touch-target px-4 py-2.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <PhoneCall className="w-4 h-4 text-rose-400" />
            <span>Emergency Contact ({emergencyContact.name})</span>
          </a>
        )}
      </div>

      {/* 4 Caregiver Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-1">
          <span className="text-xs text-slate-400 font-semibold block">Compliance Score</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-cyan-400 font-mono">
              {adherenceStats.adherencePercentToday}%
            </span>
            <span className="text-[11px] text-slate-400">today</span>
          </div>
        </div>

        <div className={`p-4 border rounded-2xl space-y-1 ${
          missedLogs.length > 0 ? 'bg-rose-950/20 border-rose-500/30' : 'bg-slate-900/80 border-slate-800'
        }`}>
          <span className="text-xs text-slate-400 font-semibold block">Missed Dose Alerts</span>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-2xl font-extrabold font-mono ${missedLogs.length > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
              {missedLogs.length}
            </span>
            <span className="text-[11px] text-slate-400">recorded</span>
          </div>
        </div>

        <div className={`p-4 border rounded-2xl space-y-1 ${
          lowStock.length > 0 ? 'bg-amber-950/20 border-amber-500/30' : 'bg-slate-900/80 border-slate-800'
        }`}>
          <span className="text-xs text-slate-400 font-semibold block">Prescription Low Stock</span>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-2xl font-extrabold font-mono ${lowStock.length > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
              {lowStock.length}
            </span>
            <span className="text-[11px] text-slate-400">medicines</span>
          </div>
        </div>

        <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-1">
          <span className="text-xs text-slate-400 font-semibold block">MediBox Hardware</span>
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${device.status === 'connected' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
            <span className="text-base font-bold text-white capitalize">{device.status}</span>
          </div>
          <span className="text-[10px] text-slate-400 block font-mono">Battery: {device.battery}%</span>
        </div>
      </div>

      {/* Low Stock Medicines Warning List */}
      {lowStock.length > 0 && (
        <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white">REFILL REQUIRED FOR PATIENT</h3>
          </div>
          <div className="divide-y divide-amber-500/20">
            {lowStock.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white">{m.name} ({m.strength})</span>
                  <p className="text-[11px] text-slate-400">Compartment #{m.compartment || 'None'}</p>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-amber-400">{m.current_stock} {m.unit} remaining</span>
                  <p className="text-[10px] text-slate-400">Threshold: {m.low_stock_threshold}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Missed Doses Audit */}
      {missedLogs.length > 0 && (
        <div className="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            <h3 className="text-sm font-bold text-white">MISSED DOSAGE HISTORY</h3>
          </div>
          <div className="divide-y divide-rose-500/20">
            {missedLogs.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white">{l.medicine_name}</span>
                  <p className="text-[11px] text-slate-400">Scheduled: {l.scheduled_time}</p>
                </div>
                <span className="font-semibold text-rose-400 uppercase text-[11px]">Unanswered</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
