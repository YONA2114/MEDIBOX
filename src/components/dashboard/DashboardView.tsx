import React, { useState, useEffect } from 'react';
import {
  Clock,
  CheckCircle2,
  Boxes,
  Cpu,
  Wifi,
  Bluetooth,
  Volume2,
  Calendar,
  PhoneCall,
  Plus,
  Stethoscope,
  Sparkles,
  ChevronRight,
  ShieldAlert,
  CheckSquare,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { speakText } from '../../utils/accessibility';

interface DashboardViewProps {
  onNavigate: (view: string) => void;
  onOpenAddMedicine: () => void;
  onOpenSimulator: () => void;
  onEditDoctor: () => void;
  onEditEmergency: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenAddMedicine,
  onOpenSimulator,
  onEditDoctor,
  onEditEmergency,
}) => {
  const {
    currentUser,
    medicationLogs,
    adherenceStats,
    nextMedication,
    device,
    doctor,
    emergencyContact,
    markDoseTaken,
    skipDose,
    syncDevice,
  } = useMediBox();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const handleNextMedTaken = () => {
    if (nextMedication && nextMedication.log) {
      markDoseTaken(nextMedication.log.id, 'manual');
    } else if (nextMedication && nextMedication.medicine) {
      const pendingLog = medicationLogs.find(
        (l) => l.medicine_id === nextMedication.medicine?.id && l.status === 'pending'
      );
      if (pendingLog) {
        markDoseTaken(pendingLog.id, 'manual');
      }
    }
  };

  const handleSpeakNextMed = () => {
    if (nextMedication && nextMedication.medicine) {
      speakText(
        `Next medication is ${nextMedication.medicine.name}, ${nextMedication.medicine.strength}. Take ${nextMedication.medicine.dose} at ${nextMedication.time}. Instructions: ${nextMedication.instructions}. Compartment ${nextMedication.compartment || 1}.`,
        currentUser?.accessibility?.speechRate || 1.0
      );
    }
  };

  const handleDeviceSync = async () => {
    setIsSyncing(true);
    await syncDevice();
    setTimeout(() => setIsSyncing(false), 500);
  };

  const todayStr = currentTime.toISOString().split('T')[0];
  const todayDoses = medicationLogs.filter((l) => l.scheduled_time.startsWith(todayStr));

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {getGreeting()}, {currentUser ? currentUser.name.split(' ')[0] : 'Patient'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Here&apos;s your medication overview for today.
          </p>
        </div>

        {/* Action button row */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => onNavigate('calendar')}
            className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0b101e] hover:bg-slate-800 text-cyan-400 border border-slate-850 rounded-lg transition-colors whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Google Calendar</span>
          </button>

          <button
            onClick={() => onNavigate('tasks')}
            className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0b101e] hover:bg-slate-800 text-cyan-400 border border-slate-850 rounded-lg transition-colors whitespace-nowrap"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Google Tasks</span>
          </button>

          <button
            onClick={onOpenAddMedicine}
            className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors shadow-sm whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Medicine</span>
          </button>

          <button
            onClick={onOpenSimulator}
            className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Simulate IoT Event</span>
          </button>
        </div>
      </div>

      {/* SECTION 8: Clean Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
          <span className="text-[11px] font-medium text-slate-400 block">Today&apos;s Doses</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-white font-mono">{adherenceStats.scheduledToday}</span>
            <span className="text-[11px] text-slate-400">total</span>
          </div>
        </div>

        <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
          <span className="text-[11px] font-medium text-slate-400 block">Taken</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-emerald-400 font-mono">{adherenceStats.takenToday}</span>
            <span className="text-[11px] text-slate-400">completed</span>
          </div>
        </div>

        <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
          <span className="text-[11px] font-medium text-slate-400 block">Missed</span>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-xl font-bold font-mono ${adherenceStats.missedToday > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
              {adherenceStats.missedToday}
            </span>
            <span className="text-[11px] text-slate-400">doses</span>
          </div>
        </div>

        <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
          <span className="text-[11px] font-medium text-slate-400 block">Adherence</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-cyan-400 font-mono">
              {adherenceStats.adherencePercentToday}%
            </span>
          </div>
        </div>

        <div 
          onClick={() => onNavigate('inventory')}
          className="p-3.5 bg-slate-900/40 hover:bg-slate-900/60 border border-slate-800/80 rounded-xl space-y-1 cursor-pointer transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-400 block">Stock Warning</span>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-xl font-bold font-mono ${adherenceStats.lowStockCount > 0 ? 'text-amber-400' : 'text-slate-200'}`}>
              {adherenceStats.lowStockCount}
            </span>
            <span className="text-[11px] text-slate-400">running low</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigate('device')}
          className="p-3.5 bg-slate-900/40 hover:bg-slate-900/60 border border-slate-800/80 rounded-xl space-y-1 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-400">MediBox</span>
            <span className={`w-1.5 h-1.5 rounded-full ${device.status === 'connected' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
          </div>
          <div className="text-xs font-semibold text-white truncate capitalize">{device.status}</div>
          <div className="text-[10px] text-slate-400 font-mono">
            {device.connection_type.toUpperCase()} · {device.battery}%
          </div>
        </div>
      </div>

      {/* SECTION 9: Next Medication Hero Card (Clean, elegant, uncluttered) */}
      {nextMedication && nextMedication.medicine ? (
        <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Next Medication
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-slate-300 font-mono flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  {nextMedication.countdownStr}
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  {nextMedication.medicine.name}
                  <span className="text-slate-400 text-lg font-normal ml-2">
                    {nextMedication.medicine.strength}
                  </span>
                </h2>
                <div className="flex items-center gap-3 text-xs text-slate-300 mt-1 flex-wrap">
                  <span>Dose: <strong className="text-white font-medium">{nextMedication.medicine.dose}</strong></span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>Time: <strong className="text-cyan-300 font-mono">{nextMedication.time}</strong></span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>{nextMedication.instructions}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400 pt-0.5">
                <span className="font-mono text-slate-300">Compartment {nextMedication.compartment || 1}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>{nextMedication.medicine.current_stock} {nextMedication.medicine.unit} in stock</span>
              </div>
            </div>

            {/* Action Buttons for Next Medication */}
            <div className="flex items-center gap-2.5 flex-wrap md:flex-nowrap">
              <button
                onClick={handleSpeakNextMed}
                title="Speak medication instructions aloud"
                className="touch-target p-2.5 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-xl border border-slate-800 transition-colors flex items-center justify-center focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label="Speak instructions aloud"
              >
                <Volume2 className="w-4 h-4 text-cyan-400" />
              </button>

              <button
                onClick={() => onNavigate('medicines')}
                className="touch-target px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-medium text-xs rounded-xl border border-slate-800 transition-colors whitespace-nowrap"
              >
                View
              </button>

              <button
                onClick={handleNextMedTaken}
                className="touch-target px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark as Taken</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 bg-slate-900/30 border border-slate-800/80 rounded-2xl text-center space-y-1.5">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
          <h3 className="text-sm font-semibold text-white">All Medications Up to Date</h3>
          <p className="text-xs text-slate-400">
            No pending doses right now. Great job adhering to your schedule!
          </p>
        </div>
      )}

      {/* Main Grid: Today's Timeline (2 Cols) + Device & Contacts (1 Col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column: Today's Schedule Timeline */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Today&apos;s Medication Schedule
            </h3>
            <button
              onClick={() => onNavigate('schedule')}
              className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
            >
              <span>Full Schedule</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {todayDoses.length === 0 ? (
              <div className="p-6 bg-slate-900/30 border border-slate-800/80 rounded-xl text-center text-xs text-slate-400">
                No scheduled doses for today yet.
              </div>
            ) : (
              todayDoses.map((dose) => (
                <div
                  key={dose.id}
                  className="p-3.5 bg-slate-900/40 border border-slate-800/80 hover:border-slate-750 rounded-xl flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center font-mono text-xs font-semibold shrink-0 ${
                        dose.status === 'taken'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : dose.status === 'missed'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {dose.status === 'taken' ? '✓' : dose.scheduled_time.split(' ')[1]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-white">{dose.medicine_name}</span>
                        <span className="text-[11px] text-slate-400">{dose.strength}</span>
                        {dose.compartment && (
                          <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                            Slot #{dose.compartment}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {dose.dose} · {dose.status === 'taken' ? `Taken at ${dose.taken_time || 'scheduled'}` : 'Scheduled'}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {dose.status === 'pending' ? (
                      <>
                        <button
                          onClick={() => skipDose(dose.id)}
                          className="touch-target px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap"
                        >
                          Skip
                        </button>
                        <button
                          onClick={() => markDoseTaken(dose.id, 'manual')}
                          className="touch-target px-3 py-1.5 text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Take</span>
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-[11px] font-medium uppercase px-2 py-0.5 rounded ${
                          dose.status === 'taken'
                            ? 'text-emerald-400 bg-emerald-500/10'
                            : 'text-rose-400 bg-rose-500/10'
                        }`}
                      >
                        {dose.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: MediBox Hardware & Doctor Cards */}
        <div className="space-y-4">
          {/* MediBox Device Hardware Quick Card */}
          <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                MediBox Dispenser
              </span>
              <span className={`w-2 h-2 rounded-full ${device.status === 'connected' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400">Device ID:</span>
                <span className="font-mono text-white">{device.device_id}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400">Connection:</span>
                <span className="text-slate-200 capitalize">{device.connection_type}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400">Chamber Temp:</span>
                <span className="font-mono text-slate-200">{device.temp_c} °C</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400">Last Synced:</span>
                <span className="text-slate-300">{device.last_seen}</span>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                onClick={handleDeviceSync}
                disabled={isSyncing}
                className="touch-target flex-1 py-1.5 px-3 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                {isSyncing ? 'Syncing...' : 'Sync'}
              </button>
              <button
                onClick={() => onNavigate('device')}
                className="touch-target flex-1 py-1.5 px-3 text-xs font-medium bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/20 rounded-lg transition-colors whitespace-nowrap"
              >
                Hardware Hub
              </button>
            </div>
          </div>

          {/* Doctor Card */}
          <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Primary Doctor
              </span>
              <button
                onClick={onEditDoctor}
                className="text-xs text-cyan-400 hover:underline whitespace-nowrap"
              >
                {doctor ? 'Edit' : '+ Add'}
              </button>
            </div>

            {doctor ? (
              <div className="space-y-2 text-xs">
                <div>
                  <h4 className="font-semibold text-white text-sm">{doctor.name}</h4>
                  <p className="text-teal-400 text-[11px]">{doctor.specialty}</p>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{doctor.hospital}</p>
                <div className="pt-1 flex items-center gap-2">
                  <a
                    href={`tel:${doctor.phone.replace(/[^0-9+]/g, '')}`}
                    className="touch-target flex-1 py-1.5 px-3 bg-teal-500/10 hover:bg-teal-500/15 border border-teal-500/20 text-teal-300 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call Clinic</span>
                  </a>
                  {doctor.email && (
                    <a
                      href={`mailto:${doctor.email}`}
                      className="touch-target flex-1 py-1.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg text-xs font-medium transition-colors flex items-center justify-center whitespace-nowrap"
                    >
                      Email
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-2 text-xs text-slate-400 space-y-2">
                <p>No primary doctor registered.</p>
                <button
                  onClick={onEditDoctor}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-cyan-300 rounded-lg text-xs font-medium"
                >
                  Register Doctor
                </button>
              </div>
            )}
          </div>

          {/* Emergency Contact Card */}
          {emergencyContact && (
            <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <span className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                  Emergency Contact
                </span>
                <button
                  onClick={onEditEmergency}
                  className="text-xs text-slate-400 hover:text-white whitespace-nowrap"
                >
                  Edit
                </button>
              </div>

              <div>
                <p className="text-xs font-semibold text-white">{emergencyContact.name}</p>
                <p className="text-[11px] text-slate-400">{emergencyContact.relationship} · {emergencyContact.phone}</p>
              </div>

              <a
                href={`tel:${emergencyContact.phone.replace(/[^0-9+]/g, '')}`}
                className="touch-target w-full py-1.5 px-3 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 text-rose-300 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call {emergencyContact.name.split(' ')[0]}</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
