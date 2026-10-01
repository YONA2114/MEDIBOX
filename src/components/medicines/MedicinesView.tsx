import React, { useState } from 'react';
import {
  Pill,
  Plus,
  Edit2,
  Trash2,
  Boxes,
  Cpu,
  AlertTriangle,
  X,
  Lock,
} from 'lucide-react';
import { Medicine, MedicineType, FoodInstruction } from '../../types';
import { useMediBox } from '../../hooks/useMediBox';

export const MedicinesView: React.FC = () => {
  const { medicines, addMedicine, updateMedicine, deleteMedicine, addStock, canEditMedications, canEditInventory, currentUser, switchDemoRole } = useMediBox();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [deletingMed, setDeletingMed] = useState<Medicine | null>(null);
  const [stockModalMed, setStockModalMed] = useState<Medicine | null>(null);
  const [stockToAdd, setStockToAdd] = useState<number>(10);
  const [stockNotes, setStockNotes] = useState('');

  // Form State for Add / Edit (Called unconditionally to comply with React Rules of Hooks)
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    generic_name: '',
    type: 'tablet' as MedicineType,
    strength: '',
    dose: '1 tablet',
    unit: 'tablets',
    frequency: '2 times/day',
    times: ['08:00', '20:00'],
    start_date: new Date().toISOString().split('T')[0],
    end_date: '2027-01-01',
    instructions: 'After food' as FoodInstruction,
    initial_stock: 30,
    current_stock: 30,
    low_stock_threshold: 6,
    daily_usage: 2,
    compartment: 1 as number | null,
    notes: '',
  });

  const openAddForm = () => {
    setFormData({
      name: '',
      brand: '',
      generic_name: '',
      type: 'tablet',
      strength: '500 mg',
      dose: '1 tablet',
      unit: 'tablets',
      frequency: '2 times/day',
      times: ['08:00', '20:00'],
      start_date: new Date().toISOString().split('T')[0],
      end_date: '2027-01-01',
      instructions: 'After food',
      initial_stock: 30,
      current_stock: 30,
      low_stock_threshold: 6,
      daily_usage: 2,
      compartment: 1,
      notes: '',
    });
    setIsAddModalOpen(true);
  };

  const openEditForm = (med: Medicine) => {
    setEditingMed(med);
    setFormData({
      name: med.name,
      brand: med.brand,
      generic_name: med.generic_name,
      type: med.type,
      strength: med.strength,
      dose: med.dose,
      unit: med.unit,
      frequency: med.frequency,
      times: [...med.times],
      start_date: med.start_date,
      end_date: med.end_date,
      instructions: med.instructions as FoodInstruction,
      initial_stock: med.initial_stock,
      current_stock: med.current_stock,
      low_stock_threshold: med.low_stock_threshold,
      daily_usage: med.daily_usage,
      compartment: med.compartment,
      notes: med.notes || '',
    });
  };

  const handleTimeChange = (index: number, val: string) => {
    const newTimes = [...formData.times];
    newTimes[index] = val;
    setFormData({ ...formData, times: newTimes });
  };

  const addTimeSlot = () => {
    setFormData({ ...formData, times: [...formData.times, '12:00'] });
  };

  const removeTimeSlot = (index: number) => {
    if (formData.times.length <= 1) return;
    const newTimes = formData.times.filter((_, idx) => idx !== index);
    setFormData({ ...formData, times: newTimes });
  };

  const handleSaveMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    if (editingMed) {
      updateMedicine(editingMed.id, formData);
      setEditingMed(null);
    } else {
      addMedicine(formData);
      setIsAddModalOpen(false);
    }
  };

  const handleConfirmDelete = () => {
    if (deletingMed) {
      deleteMedicine(deletingMed.id);
      setDeletingMed(null);
    }
  };

  const handleAddStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stockModalMed && stockToAdd > 0) {
      addStock(stockModalMed.id, Number(stockToAdd), stockNotes);
      setStockModalMed(null);
      setStockToAdd(10);
      setStockNotes('');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {currentUser?.role === 'admin' ? (
        /* Zero-Trust Administrative Barrier for Admin role */
        <div className="max-w-4xl space-y-6">
          <div className="bg-purple-950/25 border border-purple-500/30 rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center font-bold">
              <Lock className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase font-bold tracking-wider text-purple-400 bg-purple-500/10 border border-purple-500/25 px-2.5 py-0.5 rounded-full">
                Zero-Trust ABAC Security Rule 1 Enforced
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-2">
                Private Patient Prescription Data Restricted
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                MediBox enforces strict healthcare privacy segregation. Administrators manage device fleet configurations, OTA updates, and application-level settings, but <strong>do not automatically have access to private medical prescriptions</strong>.
              </p>
            </div>

            <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl space-y-2 text-xs">
              <span className="font-semibold text-slate-200">Authorized Administrative Actions:</span>
              <ul className="list-disc list-inside text-slate-400 space-y-1">
                <li>Manage ESP32 Hardware fleet tokens & telemetry (/medibox)</li>
                <li>Review immutable security & compliance audit logs (/settings)</li>
                <li>Monitor global device connectivity and WiFi/BLE health</li>
              </ul>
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-800/60">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">My Medicines</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Prescriptions, dosing schedules, and physical dispenser compartments.
              </p>
            </div>

            {!canEditMedications ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-300 text-xs self-start sm:self-auto">
                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>View-only (Patient has not granted edit access)</span>
              </div>
            ) : (
              <button
                onClick={openAddForm}
                className="touch-target inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors shadow-sm self-start sm:self-auto whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Medicine</span>
              </button>
            )}
          </div>

      {/* Medicines Grid */}
      {medicines.length === 0 ? (
        <div className="p-8 bg-slate-900/30 border border-slate-800/80 rounded-2xl text-center space-y-2.5">
          <Pill className="w-8 h-8 text-slate-600 mx-auto" />
          <h3 className="text-sm font-semibold text-white">No Medicines Added Yet</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Click &apos;Add Medicine&apos; to configure your prescriptions and assign them to dispenser compartments.
          </p>
          <button
            onClick={openAddForm}
            className="px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-lg"
          >
            Add Medicine
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {medicines.map((med) => {
            const isLowStock = med.current_stock <= med.low_stock_threshold;
            const remainingDays = med.daily_usage > 0 ? Math.floor(med.current_stock / med.daily_usage) : 99;

            return (
              <div
                key={med.id}
                className="bg-[#0b101e] border border-slate-800 hover:border-slate-750 rounded-2xl p-5 space-y-3.5 relative flex flex-col justify-between transition-colors shadow-sm"
              >
                <div className="space-y-3">
                  {/* Top Bar: Compartment and Status */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-slate-300 flex items-center gap-1 text-[11px]">
                      <Cpu className="w-3 h-3 text-cyan-400" />
                      {med.compartment ? `Compartment ${med.compartment}` : 'Unassigned'}
                    </span>

                    {isLowStock ? (
                      <span className="text-[11px] font-medium text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Low Stock ({med.current_stock} left)
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {remainingDays} days supply
                      </span>
                    )}
                  </div>

                  {/* Medicine Name and Strength */}
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">
                      {med.name}
                      <span className="text-xs font-normal text-slate-400 ml-1.5">({med.type})</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">{med.brand} · {med.strength}</p>
                    {med.generic_name && (
                      <p className="text-[11px] text-slate-500">Generic: {med.generic_name}</p>
                    )}
                  </div>

                  {/* Dosage & Schedule Details */}
                  <div className="space-y-1 text-xs bg-slate-900/50 p-2.5 rounded-xl border border-slate-800/80">
                    <div className="flex justify-between text-slate-300">
                      <span className="text-slate-400">Dose:</span>
                      <span className="font-medium text-white">{med.dose}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span className="text-slate-400">Schedule:</span>
                      <span className="font-mono text-cyan-400">{med.times.join(', ')}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span className="text-slate-400">Dietary:</span>
                      <span className="text-slate-300">{med.instructions}</span>
                    </div>
                  </div>

                  {/* Inventory Mini Bar */}
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Stock Level:</span>
                      <span className={`font-mono ${isLowStock ? 'text-amber-400 font-semibold' : 'text-slate-300'}`}>
                        {med.current_stock} / {med.initial_stock} {med.unit}
                      </span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isLowStock ? 'bg-amber-400' : 'bg-cyan-500'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.round((med.current_stock / Math.max(1, med.initial_stock)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  {canEditInventory ? (
                    <button
                      onClick={() => { setStockModalMed(med); setStockToAdd(10); }}
                      className="touch-target px-3 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      + Add Stock
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-mono">Stock: {med.current_stock}</span>
                  )}

                  {canEditMedications ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEditForm(med)}
                        className="touch-target px-2.5 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => setDeletingMed(med)}
                        className="touch-target p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                        title="Delete Medicine"
                        aria-label="Delete Medicine"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-500 font-mono italic">View Only</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </>
      )}

      {/* --- ADD / EDIT MEDICINE MODAL --- */}
      {(isAddModalOpen || editingMed) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-[calc(100%-24px)] sm:w-full max-w-2xl max-h-[calc(100vh-32px)] overflow-y-auto bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-5 sm:p-6 relative text-slate-100">
            <button
              onClick={() => { setIsAddModalOpen(false); setEditingMed(null); }}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <h2 className="text-lg font-bold text-white">
                {editingMed ? `Edit ${editingMed.name}` : 'Add New Medicine'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure prescription details, schedule frequency, and MediBox physical slot.
              </p>
            </div>

            <form onSubmit={handleSaveMedicine} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Medicine Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Paracetamol"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Tylenol Extra"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Generic Name</label>
                  <input
                    type="text"
                    value={formData.generic_name}
                    onChange={(e) => setFormData({ ...formData, generic_name: e.target.value })}
                    placeholder="e.g. Acetaminophen"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Medicine Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as MedicineType })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="tablet">Tablet</option>
                    <option value="capsule">Capsule</option>
                    <option value="syrup">Syrup</option>
                    <option value="drops">Drops</option>
                    <option value="injection">Injection</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Strength *</label>
                  <input
                    type="text"
                    value={formData.strength}
                    onChange={(e) => setFormData({ ...formData, strength: e.target.value })}
                    placeholder="e.g. 500 mg"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Dose Quantity *</label>
                  <input
                    type="text"
                    value={formData.dose}
                    onChange={(e) => setFormData({ ...formData, dose: e.target.value })}
                    placeholder="e.g. 1 tablet"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Unit</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="tablets"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Frequency</label>
                  <select
                    value={formData.frequency}
                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Once daily">Once daily</option>
                    <option value="2 times/day">2 times/day</option>
                    <option value="3 times/day">3 times/day</option>
                    <option value="4 times/day">4 times/day</option>
                    <option value="Every 8 hours">Every 8 hours</option>
                    <option value="As needed">As needed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Food / Dietary Timing</label>
                  <select
                    value={formData.instructions}
                    onChange={(e) => setFormData({ ...formData, instructions: e.target.value as FoodInstruction })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="After food">After food</option>
                    <option value="Before food">Before food</option>
                    <option value="With food">With food</option>
                    <option value="Empty stomach">Empty stomach</option>
                    <option value="No food restriction">No food restriction</option>
                  </select>
                </div>
              </div>

              {/* Medication Times */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">Medication Times</label>
                  <button
                    type="button"
                    onClick={addTimeSlot}
                    className="text-xs text-cyan-400 hover:underline"
                  >
                    + Add Time
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.times.map((t, idx) => (
                    <div key={idx} className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1.5">
                      <input
                        type="time"
                        value={t}
                        onChange={(e) => handleTimeChange(idx, e.target.value)}
                        className="bg-transparent text-white text-xs font-mono focus:outline-none"
                      />
                      {formData.times.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTimeSlot(idx)}
                          className="text-slate-500 hover:text-rose-400 p-0.5"
                          title="Remove time"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Stock Inputs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/40 p-3 rounded-xl border border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Initial Stock</label>
                  <input
                    type="number"
                    value={formData.initial_stock}
                    onChange={(e) => setFormData({ ...formData, initial_stock: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-750 rounded-lg px-2.5 py-1 text-xs text-white"
                    min={1}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Current Stock *</label>
                  <input
                    type="number"
                    value={formData.current_stock}
                    onChange={(e) => setFormData({ ...formData, current_stock: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-750 rounded-lg px-2.5 py-1 text-xs text-white"
                    min={0}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Low Threshold</label>
                  <input
                    type="number"
                    value={formData.low_stock_threshold}
                    onChange={(e) => setFormData({ ...formData, low_stock_threshold: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-750 rounded-lg px-2.5 py-1 text-xs text-white"
                    min={1}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Daily Usage</label>
                  <input
                    type="number"
                    value={formData.daily_usage}
                    onChange={(e) => setFormData({ ...formData, daily_usage: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-750 rounded-lg px-2.5 py-1 text-xs text-white"
                    min={1}
                  />
                </div>
              </div>

              {/* Compartment Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Assign MediBox Compartment:
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((num) => {
                    const isSelected = formData.compartment === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setFormData({ ...formData, compartment: num })}
                        className={`py-2 px-1 rounded-lg border text-xs font-medium transition-colors text-center ${
                          isSelected
                            ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        Slot #{num}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setEditingMed(null); }}
                  className="touch-target px-4 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="touch-target px-5 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg whitespace-nowrap"
                >
                  {editingMed ? 'Save Changes' : 'Add Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD STOCK MODAL --- */}
      {stockModalMed && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">
                Add Stock: {stockModalMed.name}
              </h3>
              <button
                onClick={() => setStockModalMed(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Current Quantity:</span>
                <span className="font-mono text-white">{stockModalMed.current_stock} {stockModalMed.unit}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>New Quantity:</span>
                <span className="font-mono text-cyan-400 font-semibold">
                  {stockModalMed.current_stock + Number(stockToAdd || 0)} {stockModalMed.unit}
                </span>
              </div>
            </div>

            <form onSubmit={handleAddStockSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Quantity to Add ({stockModalMed.unit})
                </label>
                <input
                  type="number"
                  value={stockToAdd}
                  onChange={(e) => setStockToAdd(Number(e.target.value))}
                  min={1}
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
                  value={stockNotes}
                  onChange={(e) => setStockNotes(e.target.value)}
                  placeholder="e.g. Monthly prescription refill"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStockModalMed(null)}
                  className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg whitespace-nowrap"
                >
                  Confirm Refill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DELETE CONFIRMATION MODAL --- */}
      {deletingMed && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-3.5">
            <h3 className="text-sm font-semibold text-white">Delete Medicine</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to delete <strong>{deletingMed.name}</strong>? Historical logs will be preserved.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingMed(null)}
                className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 text-xs font-semibold bg-rose-500 hover:bg-rose-400 text-white rounded-lg whitespace-nowrap"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
