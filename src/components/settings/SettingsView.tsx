import React, { useState, useEffect } from 'react';
import {
  User,
  Stethoscope,
  ShieldAlert,
  Sliders,
  Bell,
  Cpu,
  Check,
  PhoneCall,
  Mail,
  Trash2,
  Edit2,
  Plus,
  Key,
  Lock,
  ShieldCheck,
  History,
  AlertTriangle,
  X,
  FileText,
  UserPlus,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { playChime } from '../../utils/accessibility';
import { CaregiverPermissions, CaregiverInvitation } from '../../types';

interface SettingsViewProps {
  onEditDoctor: () => void;
  onEditEmergency: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onEditDoctor, onEditEmergency }) => {
  const {
    currentUser,
    updateProfile,
    doctor,
    deleteDoctor,
    emergencyContact,
    deleteEmergencyContact,
    device,
    updateDevice,
    auditLogs,
    inviteCaregiver,
    updateCaregiverPermissions,
    revokeCaregiver,
    updatePassword,
    updateEmail,
    verifyEmail,
    deleteAccount,
    syncGoogleProfile,
  } = useMediBox();

  const [activeTab, setActiveTab] = useState<'profile' | 'caregivers' | 'doctor' | 'emergency' | 'device' | 'audit'>('profile');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Profile Form state
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    date_of_birth: currentUser?.date_of_birth || '',
    address: currentUser?.address || '',
    preferred_language: currentUser?.preferred_language || 'English',
  });

  // Password Change state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passSuccess, setPassSuccess] = useState(false);

  // Invite Caregiver Modal state
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [caregiverEmail, setCaregiverEmail] = useState('');
  const [caregiverPerms, setCaregiverPerms] = useState<CaregiverPermissions>({
    view_medication: true,
    view_adherence: true,
    view_inventory: true,
    view_device: true,
    edit_medication: false,
    edit_inventory: false,
  });

  // Edit Caregiver Permissions Modal state
  const [editingCaregiver, setEditingCaregiver] = useState<CaregiverInvitation | null>(null);

  // Delete Account Confirmation state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);
  const [googleSyncMsg, setGoogleSyncMsg] = useState('');

  // Keep form synchronized with currentUser whenever auth or sync updates
  useEffect(() => {
    if (currentUser) {
      setProfileForm({
        name: currentUser.name || '',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
        date_of_birth: currentUser.date_of_birth || '',
        address: currentUser.address || '',
        preferred_language: currentUser.preferred_language || 'English',
      });
    }
  }, [currentUser]);

  const handleSyncGoogle = async () => {
    setIsSyncingGoogle(true);
    setGoogleSyncMsg('');
    try {
      const res = await syncGoogleProfile();
      if (res) {
        setGoogleSyncMsg('Successfully synced latest name, email & profile photo from Google account!');
        playChime('success');
      } else {
        setGoogleSyncMsg('Please sign in with Google to sync your Google profile details.');
      }
    } catch (err: any) {
      setGoogleSyncMsg('Could not sync with Google account.');
    } finally {
      setIsSyncingGoogle(false);
      setTimeout(() => setGoogleSyncMsg(''), 4000);
    }
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(profileForm);
    setSaveSuccess(true);
    playChime('success');
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (newPassword !== confirmPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }
    const res = updatePassword(oldPassword, newPassword);
    if (!res.success) {
      setErrorMessage(res.message || 'Failed to update password');
      return;
    }
    setPassSuccess(true);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    playChime('success');
    setTimeout(() => setPassSuccess(false), 3000);
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caregiverEmail.trim() || !caregiverEmail.includes('@')) return;

    inviteCaregiver(caregiverEmail.trim(), caregiverPerms);
    setIsInviteModalOpen(false);
    setCaregiverEmail('');
    playChime('success');
  };

  const handleSaveEditedPerms = () => {
    if (!editingCaregiver) return;
    updateCaregiverPermissions(editingCaregiver.id, editingCaregiver.permissions);
    setEditingCaregiver(null);
    playChime('success');
  };

  const handleDeleteAccountSubmit = () => {
    if (deleteConfirmText.toLowerCase() === 'delete') {
      deleteAccount();
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Security & Settings</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Manage your patient account, caregiver delegations, credentials, clinic contacts, and tamper-proof audit trail.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800">
        {[
          { id: 'profile', label: 'My Profile & Security', icon: User },
          { id: 'caregivers', label: 'Caregiver Access', icon: ShieldCheck },
          { id: 'doctor', label: 'Doctor & Clinic', icon: Stethoscope },
          { id: 'emergency', label: 'Emergency Contact', icon: ShieldAlert },
          { id: 'device', label: 'MediBox Hardware', icon: Cpu },
          { id: 'audit', label: 'Security Audit Log', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`touch-target px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Profile & Credentials */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
              <div className="flex items-center gap-3">
                {currentUser?.photo_url ? (
                  <img
                    src={currentUser.photo_url}
                    alt={currentUser.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-cyan-500/40 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-bold text-lg shrink-0">
                    {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'P'}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">{currentUser?.name || 'Patient Profile'}</h3>
                    {currentUser?.email_verified && (
                      <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono font-medium">
                        ✓ Verified Google Identity
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    Patient identity, email verification, emergency proxies & smart hardware link.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleSyncGoogle}
                  disabled={isSyncingGoogle}
                  className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-xl transition-colors whitespace-nowrap"
                  title="Auto-pull name, email address, and avatar from your Google Account"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingGoogle ? 'animate-spin' : ''}`} />
                  <span>{isSyncingGoogle ? 'Syncing...' : 'Sync with Google'}</span>
                </button>

                {saveSuccess && (
                  <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    Profile Saved
                  </span>
                )}
              </div>
            </div>

            {googleSyncMsg && (
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{googleSyncMsg}</span>
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      required
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                    {currentUser?.email_verified ? (
                      <span className="text-[11px] text-emerald-400 font-mono font-semibold whitespace-nowrap">✓ Verified</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => verifyEmail()}
                        className="px-2 py-1 text-[11px] bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-lg whitespace-nowrap"
                      >
                        Verify
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={profileForm.date_of_birth}
                    onChange={(e) => setProfileForm({ ...profileForm, date_of_birth: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Home Address</label>
                  <input
                    type="text"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Preferred Language</label>
                  <select
                    value={profileForm.preferred_language}
                    onChange={(e) => setProfileForm({ ...profileForm, preferred_language: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="English">English</option>
                    <option value="Spanish">Spanish (Español)</option>
                    <option value="Hindi">Hindi (हिंदी)</option>
                    <option value="French">French (Français)</option>
                    <option value="German">German (Deutsch)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="touch-target px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs shadow-sm transition-colors"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>

          {/* Password & Security Card */}
          <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
              <Key className="w-4 h-4 text-cyan-400" />
              <h3 className="text-base font-bold text-white">Password & Security</h3>
            </div>

            {passSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300">
                Password updated successfully. Session re-authenticated.
              </div>
            )}
            {errorMessage && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-3 max-w-md">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">New Password (min 6 characters)</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
              >
                Change Password
              </button>
            </form>
          </div>

          {/* Account Deletion Card (Section 20) */}
          <div className="bg-[#140c11] border border-rose-900/40 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <h3 className="text-base font-bold text-rose-300">Danger Zone</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Deleting your account will permanently delete your patient profile, prescriptions, hardware associations, and local data.
            </p>
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-colors"
            >
              Delete My Account
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Caregiver Access & Delegations (Section 6 & 7) */}
      {activeTab === 'caregivers' && (
        <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Caregiver Access Delegations</h3>
              <p className="text-xs text-slate-400">
                Grant specific view and edit permissions to family or nurses. Access can be updated or revoked anytime.
              </p>
            </div>

            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="touch-target inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg shadow-sm whitespace-nowrap self-start sm:self-auto"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Invite Caregiver</span>
            </button>
          </div>

          {/* Caregiver list */}
          {(!currentUser?.caregivers || currentUser.caregivers.length === 0) ? (
            <div className="text-center py-8 space-y-2">
              <ShieldCheck className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">No caregivers have been invited to this account.</p>
              <button
                onClick={() => setIsInviteModalOpen(true)}
                className="px-3.5 py-1.5 bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 rounded-lg text-xs font-semibold"
              >
                Send First Invitation
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {currentUser.caregivers.map((cg) => {
                const isRevoked = cg.status === 'revoked';
                return (
                  <div
                    key={cg.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      isRevoked
                        ? 'bg-slate-950/40 border-slate-800/40 opacity-60'
                        : 'bg-slate-900/60 border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-800/60">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{cg.caregiver_email}</span>
                          <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded font-semibold border ${
                            isRevoked
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          }`}>
                            {cg.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">Invited: {new Date(cg.invited_at).toLocaleDateString()}</p>
                      </div>

                      {!isRevoked && (
                        <div className="flex items-center gap-2 self-start sm:self-auto">
                          <button
                            onClick={() => setEditingCaregiver(cg)}
                            className="px-2.5 py-1.5 text-xs text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg"
                          >
                            Edit Permissions
                          </button>
                          <button
                            onClick={() => revokeCaregiver(cg.id)}
                            className="px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 border border-slate-800 rounded-lg"
                          >
                            Revoke Access
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Permissions Matrix */}
                    <div className="pt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${cg.permissions.view_medication ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                        <span className="text-slate-300">View Medication</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${cg.permissions.view_adherence ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                        <span className="text-slate-300">View Adherence</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${cg.permissions.view_inventory ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                        <span className="text-slate-300">View Inventory</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${cg.permissions.view_device ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                        <span className="text-slate-300">View Device</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${cg.permissions.edit_medication ? 'bg-amber-400' : 'bg-slate-600'}`} />
                        <span className="text-slate-300">Edit Medication</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${cg.permissions.edit_inventory ? 'bg-amber-400' : 'bg-slate-600'}`} />
                        <span className="text-slate-300">Edit Inventory</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Doctor */}
      {activeTab === 'doctor' && (
        <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Healthcare Provider</h3>
              <p className="text-xs text-slate-400">Primary clinician contact and appointment guidelines.</p>
            </div>
            {doctor && (
              <button
                onClick={onEditDoctor}
                className="touch-target px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-sm"
              >
                Edit Doctor Details
              </button>
            )}
          </div>

          {doctor ? (
            <div className="space-y-4">
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider font-mono">
                  Primary Healthcare Provider
                </span>
                <h4 className="text-lg font-bold text-white">{doctor.name}</h4>
                <p className="text-xs text-slate-300 font-medium">{doctor.specialty}</p>

                <div className="pt-2 text-xs text-slate-300 space-y-1">
                  <div className="flex items-center gap-2">
                    <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
                    <span>{doctor.phone}</span>
                  </div>
                  {doctor.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{doctor.email}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 text-xs text-slate-300 border-t border-slate-800/80">
                  <p className="font-semibold text-white">{doctor.hospital}</p>
                  <p className="text-slate-400">{doctor.address}</p>
                </div>

                {doctor.notes && (
                  <div className="pt-2 text-xs text-slate-300 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/80">
                    <p className="font-semibold text-cyan-300 mb-0.5">Clinical Instructions:</p>
                    <p className="text-slate-400 leading-relaxed">{doctor.notes}</p>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={deleteDoctor}
                  className="touch-target px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 border border-slate-800 rounded-lg transition-colors"
                >
                  Remove Doctor Record
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-slate-400 space-y-3">
              <p>No primary healthcare provider added yet.</p>
              <button
                onClick={onEditDoctor}
                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold"
              >
                Add Doctor Information
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Emergency Contact */}
      {activeTab === 'emergency' && (
        <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Emergency Contact & Proxy</h3>
              <p className="text-xs text-slate-400">Designated contact for urgent medical or missed medication alerts.</p>
            </div>
            {emergencyContact && (
              <button
                onClick={onEditEmergency}
                className="touch-target px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-sm"
              >
                Edit Contact
              </button>
            )}
          </div>

          {emergencyContact ? (
            <div className="space-y-4">
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider font-mono">
                  Primary Emergency Proxy
                </span>
                <h4 className="text-lg font-bold text-white">{emergencyContact.name}</h4>
                <p className="text-xs text-slate-300 font-medium">Relationship: {emergencyContact.relationship}</p>

                <div className="pt-2 text-xs text-slate-300 space-y-1">
                  <div className="flex items-center gap-2">
                    <PhoneCall className="w-3.5 h-3.5 text-rose-400" />
                    <span className="font-mono">{emergencyContact.phone}</span>
                  </div>
                  {emergencyContact.secondary_phone && (
                    <div className="flex items-center gap-2">
                      <PhoneCall className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-mono">Secondary: {emergencyContact.secondary_phone}</span>
                    </div>
                  )}
                </div>

                {emergencyContact.notes && (
                  <p className="text-slate-400 text-xs pt-1">{emergencyContact.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={`tel:${emergencyContact.phone.replace(/[^0-9+]/g, '')}`}
                  className="touch-target px-5 py-2.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 rounded-xl font-bold transition-colors flex items-center gap-2 whitespace-nowrap"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Call Emergency Contact</span>
                </a>

                <button
                  onClick={deleteEmergencyContact}
                  className="touch-target px-4 py-2 text-rose-400 hover:bg-rose-500/10 border border-slate-800 rounded-xl transition-colors whitespace-nowrap text-xs"
                >
                  Remove Contact
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-slate-400 space-y-3">
              <p>No emergency contact specified.</p>
              <button
                onClick={onEditEmergency}
                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold"
              >
                Add Emergency Contact
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Hardware Settings & Device Token (Section 9 & 10) */}
      {activeTab === 'device' && (
        <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="pb-3 border-b border-slate-800">
            <h3 className="text-base font-bold text-white">MediBox Hardware & Security Token</h3>
            <p className="text-xs text-slate-400">ESP32 hardware registration, cryptographic secret token, and device ownership.</p>
          </div>

          <div className="space-y-4 max-w-lg">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Device Name / Alias</label>
              <input
                type="text"
                value={device.device_name}
                onChange={(e) => updateDevice({ device_name: e.target.value })}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Hardware Device ID</label>
              <input
                type="text"
                value={device.device_id}
                disabled
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Device Secret Token (Hardware Credential)</label>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={device.device_secret || 'mb_sec_9938a1b02'}
                  disabled
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400 font-mono"
                />
                <button
                  type="button"
                  onClick={() => alert(`Device Secret: ${device.device_secret || 'mb_sec_9938a1b02'}\n\nUse this secret in ESP32 firmware config or X-Device-Token header.`)}
                  className="px-3 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-850 text-cyan-300 border border-slate-800 rounded-xl whitespace-nowrap"
                >
                  Reveal Token
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Used by ESP32 FreeRTOS firmware to authenticate HTTP/BLE telemetry packets to <code>POST /api/device/events</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Security Audit Trail (Section 18 & 13) */}
      {activeTab === 'audit' && (
        <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">System Security Audit Log</h3>
              <p className="text-xs text-slate-400">Append-only audit trail recording every authentication, caregiver, and device transaction.</p>
            </div>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-1 rounded-lg">
              {auditLogs.length} Logged Events
            </span>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto divide-y divide-slate-800/60 border border-slate-800/80 rounded-xl">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-400 p-6 text-center">No security logs recorded yet.</p>
            ) : (
              auditLogs.map((aud) => (
                <div key={aud.id} className="p-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-slate-900/40">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded">
                        {aud.action}
                      </span>
                      <span className="text-white font-semibold">{aud.resource}</span>
                      <span className="text-[10px] text-slate-500 font-mono">[{aud.actor_role}]</span>
                    </div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">{aud.details}</p>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap self-start sm:self-auto">
                    {aud.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --- INVITE CAREGIVER MODAL --- */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-6 relative text-slate-100">
            <button
              onClick={() => setIsInviteModalOpen(false)}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white mb-1">Invite Caregiver</h3>
            <p className="text-xs text-slate-400 mb-4">Grant granular permissions to a family member or nurse.</p>

            <form onSubmit={handleSendInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Caregiver Email</label>
                <input
                  type="email"
                  required
                  value={caregiverEmail}
                  onChange={(e) => setCaregiverEmail(e.target.value)}
                  placeholder="caregiver@example.com"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Select Granular Permissions</label>
                <div className="space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={caregiverPerms.view_medication}
                      onChange={(e) => setCaregiverPerms({ ...caregiverPerms, view_medication: e.target.checked })}
                      className="rounded text-cyan-500 focus:ring-cyan-400"
                    />
                    <span>View Medication (Names, doses, schedule)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={caregiverPerms.view_adherence}
                      onChange={(e) => setCaregiverPerms({ ...caregiverPerms, view_adherence: e.target.checked })}
                      className="rounded text-cyan-500 focus:ring-cyan-400"
                    />
                    <span>View Adherence (Compliance %, history logs)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={caregiverPerms.view_inventory}
                      onChange={(e) => setCaregiverPerms({ ...caregiverPerms, view_inventory: e.target.checked })}
                      className="rounded text-cyan-500 focus:ring-cyan-400"
                    />
                    <span>View Inventory (Current stock, warnings)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={caregiverPerms.view_device}
                      onChange={(e) => setCaregiverPerms({ ...caregiverPerms, view_device: e.target.checked })}
                      className="rounded text-cyan-500 focus:ring-cyan-400"
                    />
                    <span>View Device (MediBox online/battery status)</span>
                  </label>

                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <p className="text-[11px] font-semibold text-amber-300">Optional Edit Permissions:</p>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={caregiverPerms.edit_medication}
                        onChange={(e) => setCaregiverPerms({ ...caregiverPerms, edit_medication: e.target.checked })}
                        className="rounded text-amber-500 focus:ring-amber-400"
                      />
                      <span>Edit Medication (Requires explicit grant)</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={caregiverPerms.edit_inventory}
                        onChange={(e) => setCaregiverPerms({ ...caregiverPerms, edit_inventory: e.target.checked })}
                        className="rounded text-amber-500 focus:ring-amber-400"
                      />
                      <span>Edit Inventory (Add/correct stock levels)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl transition-colors shadow-sm"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT CAREGIVER PERMISSIONS MODAL --- */}
      {editingCaregiver && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-6 relative text-slate-100">
            <button
              onClick={() => setEditingCaregiver(null)}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white mb-1">Update Caregiver Permissions</h3>
            <p className="text-xs text-slate-400 mb-4">{editingCaregiver.caregiver_email}</p>

            <div className="space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-xs mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCaregiver.permissions.view_medication}
                  onChange={(e) => setEditingCaregiver({
                    ...editingCaregiver,
                    permissions: { ...editingCaregiver.permissions, view_medication: e.target.checked }
                  })}
                  className="rounded text-cyan-500 focus:ring-cyan-400"
                />
                <span>View Medication</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCaregiver.permissions.view_adherence}
                  onChange={(e) => setEditingCaregiver({
                    ...editingCaregiver,
                    permissions: { ...editingCaregiver.permissions, view_adherence: e.target.checked }
                  })}
                  className="rounded text-cyan-500 focus:ring-cyan-400"
                />
                <span>View Adherence</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCaregiver.permissions.view_inventory}
                  onChange={(e) => setEditingCaregiver({
                    ...editingCaregiver,
                    permissions: { ...editingCaregiver.permissions, view_inventory: e.target.checked }
                  })}
                  className="rounded text-cyan-500 focus:ring-cyan-400"
                />
                <span>View Inventory</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCaregiver.permissions.view_device}
                  onChange={(e) => setEditingCaregiver({
                    ...editingCaregiver,
                    permissions: { ...editingCaregiver.permissions, view_device: e.target.checked }
                  })}
                  className="rounded text-cyan-500 focus:ring-cyan-400"
                />
                <span>View Device</span>
              </label>

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCaregiver.permissions.edit_medication}
                    onChange={(e) => setEditingCaregiver({
                      ...editingCaregiver,
                      permissions: { ...editingCaregiver.permissions, edit_medication: e.target.checked }
                    })}
                    className="rounded text-amber-500 focus:ring-amber-400"
                  />
                  <span>Edit Medication</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCaregiver.permissions.edit_inventory}
                    onChange={(e) => setEditingCaregiver({
                      ...editingCaregiver,
                      permissions: { ...editingCaregiver.permissions, edit_inventory: e.target.checked }
                    })}
                    className="rounded text-amber-500 focus:ring-amber-400"
                  />
                  <span>Edit Inventory</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCaregiver(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditedPerms}
                className="px-4 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl"
              >
                Save Permissions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE ACCOUNT CONFIRMATION MODAL --- */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#160b0e] border border-rose-900/60 rounded-2xl shadow-2xl p-6 relative text-slate-100">
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-rose-300 mb-2">Delete My Account</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Are you sure? This will permanently delete your account, patient profile, medication prescriptions, doctor contacts, and dispenser pairing.
            </p>

            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Type <strong className="text-white">DELETE</strong> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText.toLowerCase() !== 'delete'}
                onClick={handleDeleteAccountSubmit}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white rounded-xl transition-colors shadow-sm"
              >
                Permanently Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
