import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Filter,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { MedicationLog } from '../../types';

interface ScheduleViewProps {
  onNavigate?: (view: string) => void;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({ onNavigate }) => {
  const { medicationLogs, medicines, markDoseTaken, skipDose, rescheduleDose } = useMediBox();

  const [activeTab, setActiveTab] = useState<'day' | 'week' | 'month'>('day');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'taken' | 'missed'>('all');
  const [rescheduleModalLog, setRescheduleModalLog] = useState<MedicationLog | null>(null);
  const [newTimeInput, setNewTimeInput] = useState('21:00');

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredLogs = medicationLogs.filter((log) => {
    if (activeTab === 'day') {
      if (!log.scheduled_time.startsWith(todayStr)) return false;
    }
    if (statusFilter !== 'all') {
      if (log.status !== statusFilter) return false;
    }
    return true;
  });

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rescheduleModalLog && newTimeInput) {
      rescheduleDose(rescheduleModalLog.id, newTimeInput);
      setRescheduleModalLog(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Medication Schedule</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Organize daily intakes, view chronological routines, and reschedule doses.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {onNavigate && (
            <button
              onClick={() => onNavigate('calendar')}
              className="touch-target px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Google Calendar</span>
            </button>
          )}

          {/* View Switcher: Day / Week / Month */}
          <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
            {(['day', 'week', 'month'] as const).map((view) => (
              <button
                key={view}
                onClick={() => setActiveTab(view)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                  activeTab === view
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {view} View
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter and Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0b1222] p-4 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-cyan-400" />
            Filter Status:
          </span>
          {(['all', 'pending', 'taken', 'missed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-400 font-mono">
          Showing {filteredLogs.length} schedule events
        </div>
      </div>

      {/* Schedule Items List */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-2xl text-center space-y-2">
            <Calendar className="w-8 h-8 text-slate-600 mx-auto" />
            <h3 className="text-base font-bold text-white">No Scheduled Events</h3>
            <p className="text-xs text-slate-400">
              No matching medication events for this period and filter.
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => {
            const isTaken = log.status === 'taken';
            const isMissed = log.status === 'missed';
            const isPending = log.status === 'pending';

            return (
              <div
                key={log.id}
                className="bg-[#0b1222] border border-slate-800 hover:border-slate-700 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
              >
                {/* Left: Time and Med Info */}
                <div className="flex items-start sm:items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-bold text-xs shrink-0 border ${
                      isTaken
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                        : isMissed
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                        : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    }`}
                  >
                    <span className="text-[10px] text-slate-400 font-normal">
                      {log.scheduled_time.split(' ')[0].split('-').slice(1).join('/')}
                    </span>
                    <span className="font-mono">{log.scheduled_time.split(' ')[1] || '08:00'}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-white">{log.medicine_name}</h3>
                      <span className="text-xs text-slate-400">({log.strength})</span>
                      {log.compartment && (
                        <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded">
                          Compartment #{log.compartment}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Dose: <strong>{log.dose}</strong> · Device: <span className="font-mono text-slate-400">{log.device_id}</span>
                    </p>
                    {isTaken && (
                      <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Taken at {log.taken_time || 'time'} ({log.connection_type.toUpperCase()})
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Interactive Actions */}
                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                  {isPending ? (
                    <>
                      <button
                        onClick={() => {
                          setRescheduleModalLog(log);
                          setNewTimeInput(log.scheduled_time.split(' ')[1] || '20:00');
                        }}
                        className="touch-target px-3 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Reschedule
                      </button>
                      <button
                        onClick={() => skipDose(log.id)}
                        className="touch-target px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Skip
                      </button>
                      <button
                        onClick={() => markDoseTaken(log.id, 'manual')}
                        className="touch-target px-4 py-2 text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Mark as Taken</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold uppercase px-3 py-1.5 rounded-lg border ${
                          isTaken
                            ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                            : 'text-rose-400 bg-rose-500/10 border-rose-500/30'
                        }`}
                      >
                        {log.status}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduleModalLog && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-white">Reschedule Medication</h3>
            <p className="text-xs text-slate-400">
              Change scheduled intake time for {rescheduleModalLog.medicine_name}.
            </p>

            <form onSubmit={handleRescheduleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">New Scheduled Time</label>
                <input
                  type="time"
                  value={newTimeInput}
                  onChange={(e) => setNewTimeInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleModalLog(null)}
                  className="px-4 py-2 text-xs text-slate-300 hover:text-white bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl whitespace-nowrap"
                >
                  Save New Time
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
