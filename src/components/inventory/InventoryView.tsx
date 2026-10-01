import React, { useState } from 'react';
import {
  Boxes,
  Plus,
  AlertTriangle,
  History,
  CheckCircle2,
  X,
  Edit3,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { Medicine } from '../../types';

export const InventoryView: React.FC = () => {
  const { medicines, stockTransactions, addStock, correctStock } = useMediBox();

  const [activeModalMed, setActiveModalMed] = useState<Medicine | null>(null);
  const [modalMode, setModalMode] = useState<'add' | 'correct'>('add');
  const [inputQty, setInputQty] = useState<number>(10);
  const [notes, setNotes] = useState('');

  const totalMedicines = medicines.length;
  const lowStockMedicines = medicines.filter((m) => m.current_stock <= m.low_stock_threshold);

  const handleOpenAddStock = (med: Medicine) => {
    setActiveModalMed(med);
    setModalMode('add');
    setInputQty(10);
    setNotes('');
  };

  const handleOpenCorrectStock = (med: Medicine) => {
    setActiveModalMed(med);
    setModalMode('correct');
    setInputQty(med.current_stock);
    setNotes('Physical inventory audit correction');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalMed) return;

    if (modalMode === 'add') {
      addStock(activeModalMed.id, Number(inputQty), notes);
    } else {
      correctStock(activeModalMed.id, Number(inputQty), notes);
    }
    setActiveModalMed(null);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Medicine Stock & Inventory</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Pill count tracking, estimated supply calculations, and audit history.
          </p>
        </div>
      </div>

      {/* Top Inventory Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
          <span className="text-[11px] font-medium text-slate-400 block">Total Medicines</span>
          <span className="text-xl font-bold text-white font-mono">{totalMedicines} items</span>
        </div>

        <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
          <span className="text-[11px] font-medium text-slate-400 block">Optimal Supply</span>
          <span className="text-xl font-bold text-emerald-400 font-mono">
            {totalMedicines - lowStockMedicines.length} adequate
          </span>
        </div>

        <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
          <span className="text-[11px] font-medium text-slate-400 block">Restock Warnings</span>
          <span className={`text-xl font-bold font-mono ${lowStockMedicines.length > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
            {lowStockMedicines.length} running low
          </span>
        </div>
      </div>

      {/* SECTION 14: Medicines Inventory Table / Cards */}
      <div className="bg-[#0b101e] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Active Medicines Inventory
          </span>
          <span className="text-xs text-slate-400">{medicines.length} items</span>
        </div>

        <div className="divide-y divide-slate-800/70">
          {medicines.map((med) => {
            const isLow = med.current_stock <= med.low_stock_threshold;
            const remainingDays = med.daily_usage > 0 ? Math.floor(med.current_stock / med.daily_usage) : 99;

            return (
              <div
                key={med.id}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-900/30 transition-colors"
              >
                {/* Left: Med Details */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-white">{med.name}</h4>
                    <span className="text-xs text-slate-400 font-medium">({med.strength})</span>
                    {med.compartment && (
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        Slot #{med.compartment}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
                    <span>Usage: {med.daily_usage} {med.unit}/day</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span>Low threshold: {med.low_stock_threshold} {med.unit}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span>Initial: {med.initial_stock} {med.unit}</span>
                  </div>
                </div>

                {/* Center: Live Calculation Box */}
                <div className="flex items-center gap-6 bg-slate-900/50 p-2.5 px-4 rounded-xl border border-slate-800/80 shrink-0">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Current Quantity</span>
                    <span className={`text-lg font-bold font-mono ${isLow ? 'text-amber-400' : 'text-white'}`}>
                      {med.current_stock} <span className="text-xs font-normal text-slate-400">{med.unit}</span>
                    </span>
                  </div>

                  <div className="border-l border-slate-800 pl-4">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Estimated Supply</span>
                    <span className="text-lg font-bold text-cyan-400 font-mono">
                      {remainingDays} <span className="text-xs font-normal text-slate-400">days</span>
                    </span>
                  </div>

                  <div className="border-l border-slate-800 pl-4 hidden sm:block">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Status</span>
                    {isLow ? (
                      <span className="text-xs font-semibold text-amber-400 flex items-center gap-1 mt-0.5">
                        <AlertTriangle className="w-3 h-3" />
                        Running Low
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-emerald-400 flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3 h-3" />
                        Optimal
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 self-start md:self-auto">
                  <button
                    onClick={() => handleOpenAddStock(med)}
                    className="touch-target px-3 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap"
                  >
                    + Add Stock
                  </button>
                  <button
                    onClick={() => handleOpenCorrectStock(med)}
                    className="touch-target px-3 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1"
                    title="Correct pill count based on physical inventory audit"
                  >
                    <Edit3 className="w-3 h-3 text-slate-400" />
                    <span>Audit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 15: Stock Transactions Log */}
      <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Stock Transactions Audit Log
          </span>
          <span className="text-xs text-slate-400">{stockTransactions.length} records</span>
        </div>

        {stockTransactions.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">No inventory transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2 font-medium">Timestamp</th>
                  <th className="pb-2 font-medium">Medicine</th>
                  <th className="pb-2 font-medium">Previous</th>
                  <th className="pb-2 font-medium">Change</th>
                  <th className="pb-2 font-medium">New</th>
                  <th className="pb-2 font-medium">Type</th>
                  <th className="pb-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {stockTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/30">
                    <td className="py-2.5 text-slate-400 whitespace-nowrap font-mono">{tx.timestamp}</td>
                    <td className="py-2.5 font-semibold text-white whitespace-nowrap">{tx.medicine_name}</td>
                    <td className="py-2.5 text-slate-400 font-mono">{tx.previous_quantity}</td>
                    <td className="py-2.5 font-mono font-semibold whitespace-nowrap">
                      <span className={tx.change_quantity > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {tx.change_quantity > 0 ? `+${tx.change_quantity}` : tx.change_quantity}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono font-semibold text-white">{tx.new_quantity}</td>
                    <td className="py-2.5 whitespace-nowrap">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                        {tx.transaction_type}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-400 text-[11px] truncate max-w-xs">{tx.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stock Modal (Add or Audit Correction) */}
      {activeModalMed && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">
                {modalMode === 'add' ? `Add Stock: ${activeModalMed.name}` : `Physical Audit: ${activeModalMed.name}`}
              </h3>
              <button onClick={() => setActiveModalMed(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="p-2.5 bg-slate-900/60 rounded-xl border border-slate-800 text-xs space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Current Stored:</span>
                  <span className="font-mono text-white">{activeModalMed.current_stock} {activeModalMed.unit}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>New Quantity:</span>
                  <span className="font-mono text-cyan-400 font-semibold">
                    {modalMode === 'add'
                      ? activeModalMed.current_stock + Number(inputQty || 0)
                      : Number(inputQty || 0)}{' '}
                    {activeModalMed.unit}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {modalMode === 'add' ? `Quantity to Add (${activeModalMed.unit})` : `Adjusted Quantity (${activeModalMed.unit})`}
                </label>
                <input
                  type="number"
                  value={inputQty}
                  onChange={(e) => setInputQty(Number(e.target.value))}
                  min={modalMode === 'add' ? 1 : 0}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Added 30 tablets"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModalMed(null)}
                  className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg whitespace-nowrap"
                >
                  {modalMode === 'add' ? 'Confirm Refill' : 'Update Count'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
