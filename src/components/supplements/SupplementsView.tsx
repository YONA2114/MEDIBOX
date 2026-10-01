import React, { useState } from 'react';
import {
  HeartPulse,
  Plus,
  Edit2,
  Trash2,
  Boxes,
  Bell,
  Check,
  X,
  Sparkles,
  Calendar,
  Clock,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { Supplement } from '../../types';

export const SupplementsView: React.FC = () => {
  const { supplements, addSupplement, updateSupplement, deleteSupplement, addSupplementStock } = useMediBox();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSup, setEditingSup] = useState<Supplement | null>(null);
  const [stockModalSup, setStockModalSup] = useState<Supplement | null>(null);
  const [addedQty, setAddedQty] = useState<number>(30);

  const [formData, setFormData] = useState({
    name: '',
    dosage: '1000 mg',
    unit: 'capsule',
    frequency: 'Once daily',
    schedule_time: '09:00',
    quantity: 60,
    low_stock_threshold: 15,
    start_date: new Date().toISOString().split('T')[0],
    end_date: '2027-01-01',
    reminder_enabled: true,
    notes: '',
  });

  const openAdd = () => {
    setFormData({
      name: '',
      dosage: '1000 mg',
      unit: 'capsule',
      frequency: 'Once daily',
      schedule_time: '09:00',
      quantity: 60,
      low_stock_threshold: 15,
      start_date: new Date().toISOString().split('T')[0],
      end_date: '2027-01-01',
      reminder_enabled: true,
      notes: '',
    });
    setIsAddModalOpen(true);
  };

  const openEdit = (sup: Supplement) => {
    setEditingSup(sup);
    setFormData({
      name: sup.name,
      dosage: sup.dosage,
      unit: sup.unit,
      frequency: sup.frequency,
      schedule_time: sup.schedule_time,
      quantity: sup.quantity,
      low_stock_threshold: sup.low_stock_threshold,
      start_date: sup.start_date,
      end_date: sup.end_date,
      reminder_enabled: sup.reminder_enabled,
      notes: sup.notes || '',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    if (editingSup) {
      updateSupplement(editingSup.id, formData);
      setEditingSup(null);
    } else {
      addSupplement(formData);
      setIsAddModalOpen(false);
    }
  };

  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (stockModalSup && addedQty > 0) {
      addSupplementStock(stockModalSup.id, Number(addedQty));
      setStockModalSup(null);
      setAddedQty(30);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Supplements & Wellness</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Track daily vitamins, minerals, omega oils, and dietary supplements alongside medicines.
          </p>
        </div>

        <button
          onClick={openAdd}
          className="touch-target inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl transition-colors shadow-sm self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Supplement</span>
        </button>
      </div>

      {/* Supplements Grid */}
      {supplements.length === 0 ? (
        <div className="p-8 bg-slate-900/60 border border-slate-800 rounded-2xl text-center space-y-3">
          <HeartPulse className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Supplements Added</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Add Vitamin D, Calcium, Omega-3, or multivitamin regimens to maintain comprehensive nutrition adherence.
          </p>
          <button
            onClick={openAdd}
            className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs rounded-xl"
          >
            Add First Supplement
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {supplements.map((sup) => {
            const isLow = sup.quantity <= sup.low_stock_threshold;
            return (
              <div
                key={sup.id}
                className="bg-[#0b1222] border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-sm transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded flex items-center gap-1">
                      <HeartPulse className="w-3.5 h-3.5" />
                      Wellness
                    </span>
                    {sup.reminder_enabled ? (
                      <span className="text-[10px] text-cyan-400 flex items-center gap-1">
                        <Bell className="w-3 h-3" /> Reminder On
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-500">Reminder Off</span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white tracking-tight">{sup.name}</h3>
                    <p className="text-xs text-slate-300 font-medium">{sup.dosage} ({sup.unit})</p>
                  </div>

                  <div className="space-y-1 text-xs bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    <div className="flex justify-between text-slate-300">
                      <span className="text-slate-400">Frequency:</span>
                      <span>{sup.frequency}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span className="text-slate-400">Scheduled Time:</span>
                      <span className="font-mono text-teal-400 font-bold">{sup.schedule_time}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span className="text-slate-400">Remaining Quantity:</span>
                      <span className={`font-mono font-bold ${isLow ? 'text-amber-400' : 'text-white'}`}>
                        {sup.quantity} {sup.unit}s
                      </span>
                    </div>
                  </div>

                  {sup.notes && (
                    <p className="text-[11px] text-slate-400 italic bg-slate-900/30 p-2 rounded-lg">
                      &quot;{sup.notes}&quot;
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => { setStockModalSup(sup); setAddedQty(30); }}
                    className="touch-target px-3 py-1.5 text-xs font-semibold bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-300 rounded-lg transition-colors whitespace-nowrap"
                  >
                    + Add Stock
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(sup)}
                      className="touch-target px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => deleteSupplement(sup.id)}
                      className="touch-target p-2 text-rose-400 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 rounded-lg transition-colors"
                      aria-label="Delete Supplement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Supplement Modal */}
      {(isAddModalOpen || editingSup) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-[calc(100%-24px)] sm:w-full max-w-lg bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-6 relative text-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => { setIsAddModalOpen(false); setEditingSup(null); }}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-bold text-white mb-1">
              {editingSup ? `Edit ${editingSup.name}` : 'Add Supplement'}
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Enter supplement brand or vitamin type and daily intake schedule.
            </p>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Supplement Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Vitamin D3, Omega-3 Fish Oil, Calcium"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Dosage</label>
                  <input
                    type="text"
                    value={formData.dosage}
                    onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                    placeholder="e.g. 2000 IU, 1000 mg"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Unit</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="capsule / tablet / scoop"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Frequency</label>
                  <select
                    value={formData.frequency}
                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="Once daily">Once daily</option>
                    <option value="2 times/day">2 times/day</option>
                    <option value="Alternate days">Alternate days</option>
                    <option value="Weekly">Weekly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Schedule Time</label>
                  <input
                    type="time"
                    value={formData.schedule_time}
                    onChange={(e) => setFormData({ ...formData, schedule_time: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Total Quantity</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                    min={1}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Low Stock Warning</label>
                  <input
                    type="number"
                    value={formData.low_stock_threshold}
                    onChange={(e) => setFormData({ ...formData, low_stock_threshold: Number(e.target.value) })}
                    min={1}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Clinical / Dietary Notes</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Take with breakfast containing dietary fat"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex items-center pt-1">
                <input
                  id="reminder_chk"
                  type="checkbox"
                  checked={formData.reminder_enabled}
                  onChange={(e) => setFormData({ ...formData, reminder_enabled: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-teal-500 focus:ring-teal-400"
                />
                <label htmlFor="reminder_chk" className="ml-2 text-xs text-slate-300">
                  Enable browser reminder alerts & TTS for this supplement
                </label>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setEditingSup(null); }}
                  className="px-4 py-2 text-xs text-slate-300 hover:text-white bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl whitespace-nowrap shadow-sm"
                >
                  {editingSup ? 'Save Changes' : 'Add Supplement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Stock Modal */}
      {stockModalSup && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Boxes className="w-4 h-4 text-teal-400" />
                Add Stock: {stockModalSup.name}
              </h3>
              <button onClick={() => setStockModalSup(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStock} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Quantity to Add ({stockModalSup.unit}s)
                </label>
                <input
                  type="number"
                  value={addedQty}
                  onChange={(e) => setAddedQty(Number(e.target.value))}
                  min={1}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStockModalSup(null)}
                  className="px-4 py-2 text-xs text-slate-300 hover:text-white bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl whitespace-nowrap shadow-sm"
                >
                  Add Quantity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
