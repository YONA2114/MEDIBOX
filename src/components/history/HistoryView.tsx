import React, { useState } from 'react';
import {
  History,
  Download,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Wifi,
  Bluetooth,
  Cpu,
  Search,
  FileText,
  Plus,
  ShieldCheck,
  AlertCircle,
  X,
  Lock,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { LogStatus, MedicationLog, LogCorrection } from '../../types';

export const HistoryView: React.FC = () => {
  const { medicationLogs, medicines, addLogCorrection, currentUser, switchDemoRole } = useMediBox();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [medicineFilter, setMedicineFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Correction Modal State
  const [activeCorrectionLog, setActiveCorrectionLog] = useState<MedicationLog | null>(null);
  const [correctionNote, setCorrectionNote] = useState('');
  const [correctionType, setCorrectionType] = useState<LogCorrection['correction_type']>('CLINICAL_NOTE');

  const filteredLogs = medicationLogs.filter((log) => {
    if (statusFilter !== 'all' && log.status !== statusFilter) return false;
    if (medicineFilter !== 'all' && log.medicine_id !== medicineFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        log.medicine_name.toLowerCase().includes(q) ||
        log.scheduled_time.toLowerCase().includes(q) ||
        log.device_id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSaveCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCorrectionLog || !correctionNote.trim()) return;

    addLogCorrection(activeCorrectionLog.id, correctionNote.trim(), correctionType);
    setActiveCorrectionLog(null);
    setCorrectionNote('');
  };

  const exportCSV = () => {
    const headers = ['Date_Scheduled', 'Medicine', 'Strength', 'Dose', 'Status', 'Time_Taken', 'Compartment', 'Device_ID', 'Connection', 'Corrections_Count'];
    const rows = filteredLogs.map((l) => [
      `"${l.scheduled_time}"`,
      `"${l.medicine_name}"`,
      `"${l.strength}"`,
      `"${l.dose}"`,
      `"${l.status}"`,
      `"${l.taken_time || 'N/A'}"`,
      `"${l.compartment || 'None'}"`,
      `"${l.device_id}"`,
      `"${l.connection_type}"`,
      `"${l.corrections?.length || 0}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `medibox_medication_history_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {currentUser?.role === 'admin' ? (
        <div className="space-y-6 max-w-4xl">
          <div className="bg-purple-950/25 border border-purple-500/30 rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center font-bold">
              <Lock className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase font-bold tracking-wider text-purple-400 bg-purple-500/10 border border-purple-500/25 px-2.5 py-0.5 rounded-full">
                Zero-Trust ABAC Security Rule 1 Enforced
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-2">
                Patient Medication Dosing History Isolated
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                In accordance with healthcare privacy standards, MediBox isolates patient dose timestamps, missed medication logs, and clinical corrections from administrators. Administrators may only view system audit trails and device security logs.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => switchDemoRole('patient')}
                className="touch-target px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-lg shadow-cyan-500/20"
              >
                Switch to Patient Account ({currentUser?.name || 'Patient'})
              </button>
              <button
                onClick={() => switchDemoRole('caregiver')}
                className="touch-target px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 font-bold text-xs rounded-xl transition-colors"
              >
                Switch to Caregiver Account (Sarah Johnson)
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Medication History</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 rounded-md flex items-center gap-1 font-semibold">
                  <ShieldCheck className="w-3 h-3" />
                  Sensor Verified
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Immutable sensor audit trail. Original device events cannot be rewritten; verified clinical corrections can be appended.
              </p>
            </div>

            <button
              onClick={exportCSV}
              className="touch-target inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 rounded-xl transition-colors self-start sm:self-auto whitespace-nowrap shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0b1222] p-4 rounded-2xl border border-slate-800 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medicine, date..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Filter Status */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Statuses (Taken, Missed, Pending)</option>
              <option value="taken">Taken Only</option>
              <option value="missed">Missed Only</option>
              <option value="pending">Pending Only</option>
              <option value="skipped">Skipped Only</option>
            </select>
          </div>

          {/* Filter Medicine */}
          <div>
            <select
              value={medicineFilter}
              onChange={(e) => setMedicineFilter(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Medicines</option>
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.strength})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
          <span>Found {filteredLogs.length} logged medication events</span>
          <span className="text-cyan-400 font-mono">ESP32 Hardware Ingestion Verified</span>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-[#0b1222] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/40">
                <th className="py-3 px-4 font-semibold">Scheduled Date & Time</th>
                <th className="py-3 px-4 font-semibold">Medicine & Strength</th>
                <th className="py-3 px-4 font-semibold">Dose</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Actual Taken Time</th>
                <th className="py-3 px-4 font-semibold">Compartment</th>
                <th className="py-3 px-4 font-semibold">Hardware Link</th>
                <th className="py-3 px-4 font-semibold text-right">Audit & Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No medication logs found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const isTaken = log.status === 'taken';
                  const isMissed = log.status === 'missed';
                  const hasCorrections = log.corrections && log.corrections.length > 0;

                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-slate-900/50 transition-colors">
                        <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {log.scheduled_time}
                        </td>
                        <td className="py-3 px-4 font-bold text-white whitespace-nowrap">
                          {log.medicine_name} <span className="text-slate-400 font-normal">({log.strength})</span>
                        </td>
                        <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{log.dose}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-0.5 rounded border ${
                              isTaken
                                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                                : isMissed
                                ? 'text-rose-400 bg-rose-500/10 border-rose-500/30'
                                : 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
                            }`}
                          >
                            {isTaken && <CheckCircle2 className="w-3 h-3" />}
                            {isMissed && <XCircle className="w-3 h-3" />}
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {log.taken_time || '—'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {log.compartment ? (
                            <span className="font-mono text-cyan-400 text-xs bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                              Slot #{log.compartment}
                            </span>
                          ) : (
                            <span className="text-slate-500">None</span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px]">
                            {log.connection_type === 'wifi' ? (
                              <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                            ) : log.connection_type === 'ble' ? (
                              <Bluetooth className="w-3.5 h-3.5 text-blue-400" />
                            ) : (
                              <Cpu className="w-3.5 h-3.5 text-slate-500" />
                            )}
                            <span className="uppercase">{log.connection_type}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <button
                            onClick={() => {
                              setActiveCorrectionLog(log);
                              setCorrectionNote('');
                              setCorrectionType('CLINICAL_NOTE');
                            }}
                            className="touch-target inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors"
                            title="Append clinical note or intake correction"
                          >
                            <FileText className="w-3 h-3 text-cyan-400" />
                            <span>+ Note</span>
                          </button>
                        </td>
                      </tr>

                      {/* Display Appended Corrections without rewriting original event */}
                      {hasCorrections && (
                        <tr className="bg-slate-950/60 border-b border-slate-800/80">
                          <td colSpan={8} className="py-2 px-6">
                            <div className="space-y-1.5 border-l-2 border-amber-500/50 pl-3 py-1">
                              <p className="text-[10px] uppercase font-mono tracking-wider font-semibold text-amber-400">
                                Appended Audit Corrections (Original Record Preserved):
                              </p>
                              {log.corrections!.map((c) => (
                                <div key={c.id} className="text-xs text-slate-300 flex items-start gap-2">
                                  <span className="font-semibold text-white">[{c.author_name} · {c.author_role}]:</span>
                                  <span className="font-mono text-amber-300 text-[11px] uppercase bg-amber-500/10 px-1 rounded">{c.correction_type}</span>
                                  <span className="text-slate-300">&ldquo;{c.note}&rdquo;</span>
                                  <span className="text-[10px] text-slate-500 font-mono ml-auto">{c.timestamp}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

      {/* --- ADD CLINICAL NOTE / CORRECTION MODAL --- */}
      {activeCorrectionLog && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-6 relative text-slate-100">
            <button
              onClick={() => setActiveCorrectionLog(null)}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold text-white">Append Clinical Note / Correction</h3>
            </div>

            <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-3 mb-4 text-xs text-cyan-200/90 leading-relaxed">
              <strong className="text-cyan-300">Medication History Integrity Principle:</strong> Hardware sensor events and original timestamps are permanent. Your clinical note or consumption clarification will be recorded in the audit trail alongside the original record.
            </div>

            <div className="mb-3 text-xs text-slate-300 space-y-0.5">
              <p><strong>Medicine:</strong> {activeCorrectionLog.medicine_name} ({activeCorrectionLog.strength})</p>
              <p><strong>Scheduled:</strong> {activeCorrectionLog.scheduled_time}</p>
              <p><strong>Status:</strong> {activeCorrectionLog.status} {activeCorrectionLog.taken_time ? `(at ${activeCorrectionLog.taken_time})` : ''}</p>
            </div>

            <form onSubmit={handleSaveCorrection} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Correction / Note Type
                </label>
                <select
                  value={correctionType}
                  onChange={(e) => setCorrectionType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="CLINICAL_NOTE">Clinical Note / Observation</option>
                  <option value="DOSE_NOT_CONSUMED">Dose Not Consumed / Expelled</option>
                  <option value="DELAYED_INTAKE">Delayed Intake Time Clarification</option>
                  <option value="ADVERSE_REACTION">Adverse Reaction / Symptom Noted</option>
                  <option value="WRONG_PILL">Prescription Verification Note</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Clarification Note Details
                </label>
                <textarea
                  rows={3}
                  required
                  value={correctionNote}
                  onChange={(e) => setCorrectionNote(e.target.value)}
                  placeholder="e.g. Patient took dose 20 minutes late with food; reported mild dizziness afterwards."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveCorrectionLog(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl transition-colors shadow-sm"
                >
                  Append to Audit Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
