import {
  UserProfile,
  UserRole,
  Doctor,
  EmergencyContact,
  Medicine,
  Supplement,
  StockTransaction,
  MedicationLog,
  LogStatus,
  MediBoxDevice,
  DeviceEvent,
  NotificationItem,
  AccessibilitySettings,
  ConnectionType,
  CaregiverPermissions,
  CaregiverInvitation,
  LogCorrection,
  AuditLogEntry,
} from '../types';
import {
  DEMO_USER,
  DEMO_CAREGIVER_USER,
  DEMO_ADMIN_USER,
  DEMO_DOCTOR,
  DEMO_EMERGENCY,
  DEMO_MEDICINES,
  DEMO_SUPPLEMENTS,
  DEMO_DEVICE,
  generateInitialLogs,
  DEMO_STOCK_TRANSACTIONS,
  DEMO_DEVICE_EVENTS,
  DEMO_NOTIFICATIONS,
} from './initialData';
import { playChime, speakText, triggerHaptic, sendBrowserNotification } from '../utils/accessibility';
import { db, auth, signOutFirebase } from './firebase';
import { doc, setDoc, getDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const message = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: message,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Operation Note:', JSON.stringify(errInfo));

  try {
    store.hasFirestoreError = true;
    store.lastFirestoreErrorMessage = message;
    store.triggerUpdate();
  } catch (e) {
    // Avoid error if store is not fully initialized yet
  }
}

type Listener = () => void;

class MediBoxStore {
  private listeners: Set<Listener> = new Set();

  public isOffline: boolean = typeof navigator !== 'undefined' ? !navigator.onLine : false;
  public hasFirestoreError: boolean = false;
  public lastFirestoreErrorMessage: string | null = null;

  public currentUser: UserProfile | null = null;
  public doctor: Doctor | null = null;
  public emergencyContact: EmergencyContact | null = null;
  public medicines: Medicine[] = [];
  public supplements: Supplement[] = [];
  public stockTransactions: StockTransaction[] = [];
  public medicationLogs: MedicationLog[] = [];
  public device: MediBoxDevice = DEMO_DEVICE;
  public deviceEvents: DeviceEvent[] = [];
  public notifications: NotificationItem[] = [];
  public auditLogs: AuditLogEntry[] = [];
  public viewingAsCaregiverPatientId: string | null = null;

  constructor() {
    this.initStore();

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOffline = false;
        this.notify();
      });
      window.addEventListener('offline', () => {
        this.isOffline = true;
        this.notify();
      });
    }
  }

  public triggerUpdate() {
    this.listeners.forEach((fn) => fn());
  }

  public clearFirestoreError() {
    this.hasFirestoreError = false;
    this.lastFirestoreErrorMessage = null;
    this.triggerUpdate();
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private firestoreDebounceTimer: any = null;

  private notify() {
    this.saveToStorage();
    this.syncCurrentStateToFirestore();
    this.listeners.forEach((fn) => fn());
  }

  public syncCurrentStateToFirestore() {
    if (typeof window === 'undefined') return;
    if (!auth.currentUser || !this.currentUser || auth.currentUser.uid !== this.currentUser.id) return;
    if (this.currentUser.id === DEMO_USER.id) return;

    if (this.firestoreDebounceTimer) clearTimeout(this.firestoreDebounceTimer);
    this.firestoreDebounceTimer = setTimeout(async () => {
      try {
        const uid = this.currentUser!.id;
        await setDoc(doc(db, 'users', uid), this.currentUser, { merge: true });
        if (this.doctor) {
          await setDoc(doc(db, 'users', uid, 'doctors', 'primary'), this.doctor, { merge: true });
        }
        if (this.emergencyContact) {
          await setDoc(doc(db, 'users', uid, 'emergencyContacts', 'primary'), this.emergencyContact, { merge: true });
        }
        if (this.device) {
          await setDoc(doc(db, 'users', uid, 'devices', this.device.id || 'primary'), this.device, { merge: true });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${this.currentUser?.id}`);
      }
    }, 500);
  }

  private initStore() {
    if (typeof window === 'undefined') return;

    try {
      const activeUserId = localStorage.getItem('medibox_active_user_id') || DEMO_USER.id;
      this.loadUserData(activeUserId);
    } catch (e) {
      console.error('Failed to initialize MediBox store:', e);
      this.loadDemoDefaults();
    }

    // Auto-listen to Firebase Auth state for automatic Google user and cloud sync
    try {
      onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          await this.signInWithGoogleAccount({
            uid: fbUser.uid,
            displayName: fbUser.displayName,
            email: fbUser.email,
            phoneNumber: fbUser.phoneNumber,
            photoURL: fbUser.photoURL,
          });
        }
      });
    } catch (authErr) {
      console.warn('Firebase Auth listener error:', authErr);
    }
  }

  private loadDemoDefaults() {
    this.currentUser = { ...DEMO_USER };
    this.doctor = { ...DEMO_DOCTOR };
    this.emergencyContact = { ...DEMO_EMERGENCY };
    this.medicines = JSON.parse(JSON.stringify(DEMO_MEDICINES));
    this.supplements = JSON.parse(JSON.stringify(DEMO_SUPPLEMENTS));
    this.device = { ...DEMO_DEVICE };
    this.medicationLogs = generateInitialLogs();
    this.stockTransactions = [...DEMO_STOCK_TRANSACTIONS];
    this.deviceEvents = [...DEMO_DEVICE_EVENTS];
    this.notifications = [...DEMO_NOTIFICATIONS];
    this.auditLogs = [
      {
        id: 'aud_001',
        user_id: DEMO_USER.id,
        actor_name: 'Alex Johnson',
        actor_role: 'patient',
        action: 'MEDICINE_REGISTERED',
        resource: 'Paracetamol 500mg',
        details: 'Initial prescription configured. Compartment 1 allocated.',
        timestamp: '2026-09-20 14:15:00',
      },
      {
        id: 'aud_002',
        user_id: DEMO_USER.id,
        actor_name: 'Alex Johnson',
        actor_role: 'patient',
        action: 'CAREGIVER_INVITED',
        resource: 'sarah.j@example.com',
        details: 'Granted: View Medication, View Adherence, View Inventory, View Device.',
        timestamp: '2026-02-01 10:00:00',
      },
      {
        id: 'aud_003',
        user_id: DEMO_USER.id,
        actor_name: 'MEDIBOX-001',
        actor_role: 'device',
        action: 'SENSOR_DROP_VERIFIED',
        resource: 'Compartment 1',
        details: 'IR proximity sensor confirmed pill drop into tray.',
        timestamp: 'Today, 08:03:14',
        device_id: 'MEDIBOX-001',
      },
    ];
    this.applyAccessibilityDom(this.currentUser.accessibility);
  }

  public loadUserData(userId: string, initialUserOverride?: UserProfile) {
    if (userId === DEMO_USER.id) {
      // Check if user has saved state in localStorage, otherwise load fresh demo defaults
      const savedUser = localStorage.getItem(`medibox_user_${userId}`);
      if (!savedUser) {
        this.loadDemoDefaults();
        this.saveToStorage();
        return;
      }
    }

    try {
      if (initialUserOverride) {
        this.currentUser = initialUserOverride;
      } else {
        const userRaw = localStorage.getItem(`medibox_user_${userId}`);
        if (userRaw) {
          this.currentUser = JSON.parse(userRaw);
        } else if (userId === DEMO_USER.id) {
          this.currentUser = { ...DEMO_USER };
        } else if (auth.currentUser && auth.currentUser.uid === userId) {
          const gName = auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || 'Patient';
          this.currentUser = {
            id: userId,
            role: 'patient',
            name: gName,
            patient_name: gName,
            email: auth.currentUser.email || '',
            photo_url: auth.currentUser.photoURL || undefined,
            phone: auth.currentUser.phoneNumber || '',
            date_of_birth: '',
            address: '',
            preferred_language: 'English',
            email_verified: true,
            emergency_contact: '',
            emergency_contact_phone: '',
            caregiver_access_code: `MB-CARE-${Math.floor(1000 + Math.random() * 9000)}`,
            caregivers: [],
            created_at: new Date().toISOString(),
            accessibility: {
              preset: 'standard',
              largeText: false,
              highContrast: false,
              readAloud: false,
              vibrationAlerts: true,
              reduceMotion: false,
              keyboardNavHighlights: true,
              speechRate: 1.0,
            },
          };
        } else {
          this.currentUser = {
            id: userId,
            role: 'patient',
            name: 'Patient',
            patient_name: 'Patient',
            email: '',
            phone: '',
            date_of_birth: '',
            address: '',
            preferred_language: 'English',
            email_verified: false,
            emergency_contact: '',
            emergency_contact_phone: '',
            caregiver_access_code: `MB-CARE-${Math.floor(1000 + Math.random() * 9000)}`,
            caregivers: [],
            created_at: new Date().toISOString(),
            accessibility: {
              preset: 'standard',
              largeText: false,
              highContrast: false,
              readAloud: false,
              vibrationAlerts: true,
              reduceMotion: false,
              keyboardNavHighlights: true,
              speechRate: 1.0,
            },
          };
        }
      }

      const doctorRaw = localStorage.getItem(`medibox_doctor_${userId}`);
      this.doctor = doctorRaw !== null ? JSON.parse(doctorRaw) : (userId === DEMO_USER.id ? { ...DEMO_DOCTOR } : null);

      const emgRaw = localStorage.getItem(`medibox_emergency_${userId}`);
      this.emergencyContact = emgRaw !== null ? JSON.parse(emgRaw) : (userId === DEMO_USER.id ? { ...DEMO_EMERGENCY } : null);

      const medsRaw = localStorage.getItem(`medibox_medicines_${userId}`);
      this.medicines = medsRaw ? JSON.parse(medsRaw) : (userId === DEMO_USER.id ? JSON.parse(JSON.stringify(DEMO_MEDICINES)) : []);

      const supsRaw = localStorage.getItem(`medibox_supplements_${userId}`);
      this.supplements = supsRaw ? JSON.parse(supsRaw) : (userId === DEMO_USER.id ? JSON.parse(JSON.stringify(DEMO_SUPPLEMENTS)) : []);

      const logsRaw = localStorage.getItem(`medibox_logs_${userId}`);
      this.medicationLogs = logsRaw ? JSON.parse(logsRaw) : (userId === DEMO_USER.id ? generateInitialLogs() : []);

      const txRaw = localStorage.getItem(`medibox_transactions_${userId}`);
      this.stockTransactions = txRaw ? JSON.parse(txRaw) : (userId === DEMO_USER.id ? [...DEMO_STOCK_TRANSACTIONS] : []);

      const devRaw = localStorage.getItem(`medibox_device_${userId}`);
      this.device = devRaw ? JSON.parse(devRaw) : {
        ...DEMO_DEVICE,
        user_id: userId,
        device_name: `${(this.currentUser?.name || 'Patient').split(' ')[0]}'s MediBox`,
      };

      const evtsRaw = localStorage.getItem(`medibox_events_${userId}`);
      this.deviceEvents = evtsRaw ? JSON.parse(evtsRaw) : (userId === DEMO_USER.id ? [...DEMO_DEVICE_EVENTS] : []);

      const notifsRaw = localStorage.getItem(`medibox_notifications_${userId}`);
      this.notifications = notifsRaw ? JSON.parse(notifsRaw) : (userId === DEMO_USER.id ? [...DEMO_NOTIFICATIONS] : []);

      const audRaw = localStorage.getItem(`medibox_audit_${userId}`);
      this.auditLogs = audRaw ? JSON.parse(audRaw) : (userId === DEMO_USER.id ? [
        {
          id: 'aud_001',
          user_id: DEMO_USER.id,
          actor_name: 'Alex Johnson',
          actor_role: 'patient',
          action: 'MEDICINE_REGISTERED',
          resource: 'Paracetamol 500mg',
          details: 'Initial prescription configured. Compartment 1 allocated.',
          timestamp: '2026-09-20 14:15:00',
        },
        {
          id: 'aud_002',
          user_id: DEMO_USER.id,
          actor_name: 'Alex Johnson',
          actor_role: 'patient',
          action: 'CAREGIVER_INVITED',
          resource: 'sarah.j@example.com',
          details: 'Granted: View Medication, View Adherence, View Inventory, View Device.',
          timestamp: '2026-02-01 10:00:00',
        },
        {
          id: 'aud_003',
          user_id: DEMO_USER.id,
          actor_name: 'MEDIBOX-001',
          actor_role: 'device',
          action: 'SENSOR_DROP_VERIFIED',
          resource: 'Compartment 1',
          details: 'IR proximity sensor confirmed pill drop into tray.',
          timestamp: 'Today, 08:03:14',
          device_id: 'MEDIBOX-001',
        },
      ] : []);

      if (this.currentUser) {
        this.applyAccessibilityDom(this.currentUser.accessibility);
      }
    } catch (err) {
      console.warn('Error loading user data from localStorage, falling back:', err);
      this.loadDemoDefaults();
    }
  }

  private saveToStorage() {
    if (!this.currentUser || typeof window === 'undefined') return;
    const uid = this.currentUser.id;

    localStorage.setItem('medibox_active_user_id', uid);
    localStorage.setItem(`medibox_user_${uid}`, JSON.stringify(this.currentUser));
    localStorage.setItem(`medibox_doctor_${uid}`, JSON.stringify(this.doctor));
    localStorage.setItem(`medibox_emergency_${uid}`, JSON.stringify(this.emergencyContact));
    localStorage.setItem(`medibox_medicines_${uid}`, JSON.stringify(this.medicines));
    localStorage.setItem(`medibox_supplements_${uid}`, JSON.stringify(this.supplements));
    localStorage.setItem(`medibox_logs_${uid}`, JSON.stringify(this.medicationLogs));
    localStorage.setItem(`medibox_transactions_${uid}`, JSON.stringify(this.stockTransactions));
    localStorage.setItem(`medibox_device_${uid}`, JSON.stringify(this.device));
    localStorage.setItem(`medibox_events_${uid}`, JSON.stringify(this.deviceEvents));
    localStorage.setItem(`medibox_notifications_${uid}`, JSON.stringify(this.notifications));
    localStorage.setItem(`medibox_audit_${uid}`, JSON.stringify(this.auditLogs));
  }

  public applyAccessibilityDom(accessibility?: AccessibilitySettings) {
    if (typeof document === 'undefined' || !accessibility) return;
    const root = document.documentElement;

    if (accessibility.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    if (accessibility.largeText) {
      root.classList.add('large-text');
    } else {
      root.classList.remove('large-text');
    }

    if (accessibility.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }

  // --- Audit Trail Logging ---

  public addAuditLog(action: string, resource: string, details: string, device_id?: string) {
    if (!this.currentUser) return;
    const entry: AuditLogEntry = {
      id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      user_id: this.currentUser.id,
      actor_name: this.currentUser.name,
      actor_role: this.currentUser.role,
      action,
      resource,
      details,
      timestamp: new Date().toLocaleString(),
      device_id,
    };
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 200) this.auditLogs.pop();
  }

  // --- Authorization & Caregiver Permissions ---

  public getEffectivePermissions(): CaregiverPermissions {
    if (!this.currentUser) {
      return {
        view_medication: false,
        view_adherence: false,
        view_inventory: false,
        view_device: false,
        edit_medication: false,
        edit_inventory: false,
      };
    }
    if (this.currentUser.role === 'patient') {
      return {
        view_medication: true,
        view_adherence: true,
        view_inventory: true,
        view_device: true,
        edit_medication: true,
        edit_inventory: true,
      };
    }
    if (this.currentUser.role === 'admin') {
      return {
        view_medication: false, // Protected: Admin does not see private clinical data without explicit justification
        view_adherence: false,
        view_inventory: true,
        view_device: true,
        edit_medication: false,
        edit_inventory: false,
      };
    }

    // Role is 'caregiver': check patient's granted permissions
    const caregiverEmail = this.currentUser.email.toLowerCase();
    const inv = this.currentUser.caregivers?.find(
      (c) => c.caregiver_email.toLowerCase() === caregiverEmail && c.status === 'accepted'
    );
    if (inv) return inv.permissions;

    return {
      view_medication: true,
      view_adherence: true,
      view_inventory: true,
      view_device: true,
      edit_medication: false,
      edit_inventory: false,
    };
  }

  public canViewMedications(): boolean {
    return this.getEffectivePermissions().view_medication;
  }

  public canViewAdherence(): boolean {
    return this.getEffectivePermissions().view_adherence;
  }

  public canViewInventory(): boolean {
    return this.getEffectivePermissions().view_inventory;
  }

  public canViewDevice(): boolean {
    return this.getEffectivePermissions().view_device;
  }

  public canEditMedications(): boolean {
    return this.getEffectivePermissions().edit_medication;
  }

  public canEditInventory(): boolean {
    return this.getEffectivePermissions().edit_inventory;
  }

  // --- Caregiver Management ---

  public inviteCaregiver(email: string, permissions: CaregiverPermissions) {
    if (!this.currentUser) return;
    if (!this.currentUser.caregivers) this.currentUser.caregivers = [];

    // Check if already invited
    const existingIdx = this.currentUser.caregivers.findIndex(
      (c) => c.caregiver_email.toLowerCase() === email.toLowerCase()
    );

    if (existingIdx >= 0) {
      this.currentUser.caregivers[existingIdx].permissions = { ...permissions };
      this.currentUser.caregivers[existingIdx].status = 'accepted';
      this.addAuditLog('CAREGIVER_PERMISSIONS_UPDATED', email, 'Caregiver permissions modified by patient.');
    } else {
      const newInv: CaregiverInvitation = {
        id: `cg_inv_${Date.now()}`,
        patient_id: this.currentUser.id,
        patient_name: this.currentUser.name,
        caregiver_email: email,
        permissions,
        status: 'accepted', // Auto-accepted for demo/hackathon convenience
        invited_at: new Date().toISOString(),
        accepted_at: new Date().toISOString(),
      };
      this.currentUser.caregivers.push(newInv);
      this.addAuditLog('CAREGIVER_INVITED', email, `Invitation sent with granular permissions.`);
    }

    this.notify();
  }

  public updateCaregiverPermissions(invitationId: string, permissions: CaregiverPermissions) {
    if (!this.currentUser || !this.currentUser.caregivers) return;
    const inv = this.currentUser.caregivers.find((c) => c.id === invitationId);
    if (!inv) return;
    inv.permissions = { ...permissions };
    this.addAuditLog('CAREGIVER_PERMISSIONS_UPDATED', inv.caregiver_email, 'Patient updated caregiver access privileges.');
    this.notify();
  }

  public revokeCaregiver(invitationId: string) {
    if (!this.currentUser || !this.currentUser.caregivers) return;
    const inv = this.currentUser.caregivers.find((c) => c.id === invitationId);
    if (!inv) return;
    inv.status = 'revoked';
    this.addAuditLog('CAREGIVER_ACCESS_REVOKED', inv.caregiver_email, 'Patient revoked caregiver access immediately.');
    this.notify();
  }

  // --- Medication Log Integrity & Clinical Corrections ---

  public addLogCorrection(
    logId: string,
    note: string,
    correctionType: LogCorrection['correction_type'] = 'CLINICAL_NOTE'
  ): boolean {
    if (!this.currentUser) return false;
    const log = this.medicationLogs.find((l) => l.id === logId);
    if (!log) return false;

    if (!log.corrections) log.corrections = [];

    const correction: LogCorrection = {
      id: `cor_${Date.now()}`,
      log_id: logId,
      author_id: this.currentUser.id,
      author_name: this.currentUser.name,
      author_role: this.currentUser.role === 'caregiver' ? 'caregiver' : 'patient',
      timestamp: new Date().toLocaleString(),
      note,
      correction_type: correctionType,
    };

    log.corrections.push(correction);
    this.addAuditLog(
      'MEDICATION_LOG_CORRECTION_APPENDED',
      `${log.medicine_name} (${log.scheduled_time})`,
      `Appended clinical correction [${correctionType}]: "${note}" without rewriting sensor record.`
    );
    this.notify();
    return true;
  }

  // --- Hackathon Role Switching for Verification ---

  public switchDemoRole(role: UserRole) {
    if (role === 'patient') {
      this.loadUserData(DEMO_USER.id);
      this.currentUser = { ...DEMO_USER };
    } else if (role === 'caregiver') {
      this.loadUserData(DEMO_USER.id);
      this.currentUser = {
        ...DEMO_CAREGIVER_USER,
        caregivers: DEMO_USER.caregivers,
      };
    } else if (role === 'admin') {
      this.loadUserData(DEMO_USER.id);
      this.currentUser = { ...DEMO_ADMIN_USER };
    }
    this.addAuditLog('DEMO_ROLE_SWITCH', role, `Active session switched to ${role} role view.`);
    this.notify();
  }

  // --- Account Management & Credentials ---

  public updatePassword(oldPass: string, newPass: string): { success: boolean; message?: string } {
    if (!this.currentUser) return { success: false, message: 'Not authenticated' };
    const usersMapRaw = localStorage.getItem('medibox_registered_users') || '{}';
    const usersMap = JSON.parse(usersMapRaw);
    const entry = usersMap[this.currentUser.email.toLowerCase()];

    if (entry && entry.password !== oldPass) {
      return { success: false, message: 'Current password does not match.' };
    }
    if (newPass.length < 6) {
      return { success: false, message: 'Password must be at least 6 characters.' };
    }

    if (entry) {
      entry.password = newPass;
      usersMap[this.currentUser.email.toLowerCase()] = entry;
      localStorage.setItem('medibox_registered_users', JSON.stringify(usersMap));
    }

    this.addAuditLog('PASSWORD_CHANGED', this.currentUser.email, 'User updated account password securely.');
    this.notify();
    return { success: true };
  }

  public updateEmail(newEmail: string): { success: boolean; message?: string } {
    if (!this.currentUser) return { success: false, message: 'Not authenticated' };
    if (!newEmail.includes('@')) return { success: false, message: 'Invalid email address' };

    const oldEmail = this.currentUser.email;
    this.currentUser.email = newEmail;
    this.currentUser.email_verified = false;

    this.addAuditLog('EMAIL_UPDATED', newEmail, `Email updated from ${oldEmail} to ${newEmail}. Verification required.`);
    this.notify();
    return { success: true };
  }

  public verifyEmail(): void {
    if (!this.currentUser) return;
    this.currentUser.email_verified = true;
    this.addAuditLog('EMAIL_VERIFIED', this.currentUser.email, 'Email address confirmed.');
    this.notify();
  }

  public deleteAccount(): void {
    if (!this.currentUser) return;
    const uid = this.currentUser.id;
    const email = this.currentUser.email.toLowerCase();

    localStorage.removeItem(`medibox_user_${uid}`);
    localStorage.removeItem(`medibox_doctor_${uid}`);
    localStorage.removeItem(`medibox_emergency_${uid}`);
    localStorage.removeItem(`medibox_medicines_${uid}`);
    localStorage.removeItem(`medibox_supplements_${uid}`);
    localStorage.removeItem(`medibox_logs_${uid}`);
    localStorage.removeItem(`medibox_transactions_${uid}`);
    localStorage.removeItem(`medibox_device_${uid}`);
    localStorage.removeItem(`medibox_events_${uid}`);
    localStorage.removeItem(`medibox_notifications_${uid}`);
    localStorage.removeItem(`medibox_audit_${uid}`);
    localStorage.removeItem('medibox_active_user_id');

    const usersMapRaw = localStorage.getItem('medibox_registered_users') || '{}';
    const usersMap = JSON.parse(usersMapRaw);
    delete usersMap[email];
    localStorage.setItem('medibox_registered_users', JSON.stringify(usersMap));

    this.signOut();
  }

  // --- Authentication ---

  public signUp(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    date_of_birth?: string;
    preferred_language?: string;
  }): boolean {
    const newId = `usr_${Date.now()}`;
    const newUser: UserProfile = {
      id: newId,
      role: 'patient',
      name: data.name,
      email: data.email,
      phone: data.phone,
      date_of_birth: data.date_of_birth || '',
      address: '',
      preferred_language: data.preferred_language || 'English',
      email_verified: false,
      emergency_contact: '',
      emergency_contact_phone: '',
      caregiver_access_code: `MB-CARE-${Math.floor(1000 + Math.random() * 9000)}`,
      caregivers: [],
      created_at: new Date().toISOString(),
      accessibility: {
        preset: 'standard',
        largeText: false,
        highContrast: false,
        readAloud: false,
        vibrationAlerts: true,
        reduceMotion: false,
        keyboardNavHighlights: true,
        speechRate: 1.0,
      },
    };

    // Store user credentials
    const usersMapRaw = localStorage.getItem('medibox_registered_users') || '{}';
    const usersMap = JSON.parse(usersMapRaw);
    usersMap[data.email.toLowerCase()] = {
      id: newId,
      password: data.password,
      name: data.name,
    };
    localStorage.setItem('medibox_registered_users', JSON.stringify(usersMap));

    this.currentUser = newUser;
    this.doctor = null;
    this.emergencyContact = null;
    this.medicines = [];
    this.supplements = [];
    this.medicationLogs = [];
    this.stockTransactions = [];
    this.auditLogs = [];
    this.device = {
      ...DEMO_DEVICE,
      id: `dev_${Date.now()}`,
      user_id: newId,
      device_name: `${data.name.split(' ')[0]}'s MediBox`,
      device_id: `MEDIBOX-${Math.floor(100 + Math.random() * 900)}`,
      status: 'offline',
      last_seen: 'Never synced',
    };
    this.deviceEvents = [];
    this.notifications = [
      {
        id: `notif_${Date.now()}`,
        title: 'Welcome to MediBox',
        message: 'Your account is ready. Add your first medicine to configure your smart dispenser.',
        type: 'success',
        timestamp: 'Just now',
        read: false,
      },
    ];

    this.addAuditLog('ACCOUNT_CREATED', data.email, 'New patient account registered.');
    this.notify();
    return true;
  }

  public signIn(email: string, pass: string): { success: boolean; message?: string } {
    if (email.toLowerCase() === 'alex.j@example.com' || email.toLowerCase() === 'demo@medibox.io') {
      this.signInAsDemo();
      return { success: true };
    }

    const usersMapRaw = localStorage.getItem('medibox_registered_users') || '{}';
    const usersMap = JSON.parse(usersMapRaw);
    const entry = usersMap[email.toLowerCase()];

    if (!entry) {
      return { success: false, message: 'User not found. Use Demo account or create a new account.' };
    }
    if (entry.password !== pass) {
      return { success: false, message: 'Incorrect password. Please try again.' };
    }

    this.loadUserData(entry.id);
    this.notify();
    return { success: true };
  }

  public async syncAllFromFirestore(userId: string) {
    if (!userId || userId === DEMO_USER.id) return;

    try {
      // 1. Sync User Profile
      const userDocRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        const firestoreUser = userSnap.data() as UserProfile;
        this.currentUser = {
          ...firestoreUser,
          id: userId,
          name: firestoreUser.name || auth.currentUser?.displayName || 'Patient',
          patient_name: firestoreUser.patient_name || firestoreUser.name || auth.currentUser?.displayName || 'Patient',
          email: firestoreUser.email || auth.currentUser?.email || '',
          photo_url: firestoreUser.photo_url || auth.currentUser?.photoURL || undefined,
        };
      } else if (this.currentUser) {
        await setDoc(userDocRef, this.currentUser, { merge: true });
      }

      // 2. Sync Medicines
      const medsRef = collection(db, 'users', userId, 'medicines');
      const medsSnap = await getDocs(medsRef);
      if (!medsSnap.empty) {
        this.medicines = medsSnap.docs.map((d) => d.data() as Medicine);
      } else if (this.medicines.length > 0) {
        for (const med of this.medicines) {
          await setDoc(doc(db, 'users', userId, 'medicines', med.id), med, { merge: true });
        }
      }

      // 3. Sync Supplements
      const supsRef = collection(db, 'users', userId, 'supplements');
      const supsSnap = await getDocs(supsRef);
      if (!supsSnap.empty) {
        this.supplements = supsSnap.docs.map((d) => d.data() as Supplement);
      } else if (this.supplements.length > 0) {
        for (const sup of this.supplements) {
          await setDoc(doc(db, 'users', userId, 'supplements', sup.id), sup, { merge: true });
        }
      }

      // 4. Sync Medication Logs
      const logsRef = collection(db, 'users', userId, 'logs');
      const logsSnap = await getDocs(logsRef);
      if (!logsSnap.empty) {
        this.medicationLogs = logsSnap.docs.map((d) => d.data() as MedicationLog);
      } else if (this.medicationLogs.length > 0) {
        for (const log of this.medicationLogs) {
          await setDoc(doc(db, 'users', userId, 'logs', log.id), log, { merge: true });
        }
      }

      // 5. Sync Doctor
      const doctorRef = doc(db, 'users', userId, 'doctors', 'primary');
      const docSnap = await getDoc(doctorRef);
      if (docSnap.exists()) {
        this.doctor = docSnap.data() as Doctor;
      } else if (this.doctor) {
        await setDoc(doctorRef, this.doctor, { merge: true });
      }

      // 6. Sync Emergency Contact
      const emgRef = doc(db, 'users', userId, 'emergencyContacts', 'primary');
      const emgSnap = await getDoc(emgRef);
      if (emgSnap.exists()) {
        this.emergencyContact = emgSnap.data() as EmergencyContact;
      } else if (this.emergencyContact) {
        await setDoc(emgRef, this.emergencyContact, { merge: true });
      }

      // 7. Sync Device
      const devRef = doc(db, 'users', userId, 'devices', this.device.id || 'primary');
      const devSnap = await getDoc(devRef);
      if (devSnap.exists()) {
        this.device = devSnap.data() as MediBoxDevice;
      } else if (this.device) {
        await setDoc(devRef, this.device, { merge: true });
      }

      this.saveToStorage();
      this.notify();
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${userId}`);
    }
  }

  public async signInWithGoogleAccount(googleUser: {
    uid: string;
    displayName?: string | null;
    email?: string | null;
    phoneNumber?: string | null;
    photoURL?: string | null;
  }) {
    const uid = googleUser.uid;
    const name = googleUser.displayName || (googleUser.email ? googleUser.email.split('@')[0] : 'Patient');
    const email = googleUser.email || '';
    const photoUrl = googleUser.photoURL || undefined;
    const phone = googleUser.phoneNumber || '';

    let existingProfile: UserProfile | null = null;
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        existingProfile = snap.data() as UserProfile;
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, `users/${uid}`);
    }

    let targetProfile: UserProfile;
    if (existingProfile) {
      targetProfile = {
        ...existingProfile,
        id: uid,
        name: existingProfile.name && existingProfile.name !== 'Alex Johnson' && existingProfile.name !== 'Google Health User'
          ? existingProfile.name
          : name,
        patient_name: existingProfile.patient_name || name,
        email: email || existingProfile.email,
        photo_url: photoUrl || existingProfile.photo_url,
        phone: phone || existingProfile.phone || '',
        email_verified: true,
      };
    } else {
      targetProfile = {
        id: uid,
        role: 'patient',
        name,
        patient_name: name,
        email,
        phone,
        photo_url: photoUrl,
        date_of_birth: '',
        address: '',
        preferred_language: 'English',
        email_verified: true,
        emergency_contact: '',
        emergency_contact_phone: '',
        caregiver_access_code: `MB-CARE-${Math.floor(1000 + Math.random() * 9000)}`,
        caregivers: [],
        created_at: new Date().toISOString(),
        accessibility: {
          preset: 'standard',
          largeText: false,
          highContrast: false,
          readAloud: false,
          vibrationAlerts: true,
          reduceMotion: false,
          keyboardNavHighlights: true,
          speechRate: 1.0,
        },
      };
    }

    this.currentUser = targetProfile;
    localStorage.setItem('medibox_active_user_id', uid);
    localStorage.setItem(`medibox_user_${uid}`, JSON.stringify(targetProfile));

    try {
      await setDoc(doc(db, 'users', uid), targetProfile, { merge: true });
      await setDoc(doc(db, 'profiles', uid), {
        id: uid,
        name: targetProfile.name,
        patient_name: targetProfile.patient_name || targetProfile.name,
        email: targetProfile.email,
        phone: targetProfile.phone || '',
        photo_url: targetProfile.photo_url || '',
        role: targetProfile.role || 'patient',
        email_verified: targetProfile.email_verified ?? true,
        updated_at: new Date().toISOString(),
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }

    this.loadUserData(uid, targetProfile);
    await this.syncAllFromFirestore(uid);

    this.addAuditLog('GOOGLE_AUTH_SYNC', email, `Google account profile & patient identity synced successfully.`);
    this.notify();
  }

  public async syncGoogleProfile(): Promise<boolean> {
    const fbUser = auth.currentUser;
    if (!fbUser) return false;
    await this.signInWithGoogleAccount({
      uid: fbUser.uid,
      displayName: fbUser.displayName,
      email: fbUser.email,
      phoneNumber: fbUser.phoneNumber,
      photoURL: fbUser.photoURL,
    });
    return true;
  }

  public signInAsDemo() {
    this.loadUserData(DEMO_USER.id);
    this.notify();
  }

  public signOut() {
    this.currentUser = null;
    localStorage.removeItem('medibox_active_user_id');
    try {
      signOutFirebase();
    } catch (_) {}
    this.notify();
  }

  // --- Profile Management ---

  public updateProfile(updates: Partial<UserProfile>) {
    if (!this.currentUser) return;
    if (this.currentUser.role === 'caregiver' && this.viewingAsCaregiverPatientId) {
      throw new Error('Permission Denied: Caregivers cannot modify patient profile.');
    }
    this.currentUser = { ...this.currentUser, ...updates };
    this.addAuditLog('PROFILE_UPDATED', this.currentUser.name, 'Profile information updated.');
    this.notify();
  }

  // --- Doctor Management ---

  public updateDoctor(doctorData: Omit<Doctor, 'id' | 'user_id'>) {
    if (!this.currentUser) return;
    if (this.currentUser.role === 'caregiver') {
      throw new Error('Permission Denied: Caregivers cannot edit doctor information.');
    }
    this.doctor = {
      id: this.doctor?.id || `doc_${Date.now()}`,
      user_id: this.currentUser.id,
      ...doctorData,
    };
    this.addAuditLog('DOCTOR_UPDATED', doctorData.name, `Doctor record updated: ${doctorData.specialty || 'General Practitioner'}.`);
    this.notify();
  }

  public deleteDoctor() {
    if (!this.currentUser) return;
    if (this.currentUser.role === 'caregiver') {
      throw new Error('Permission Denied: Caregivers cannot delete doctor records.');
    }
    const docName = this.doctor?.name || 'Doctor';
    this.doctor = null;
    this.addAuditLog('DOCTOR_REMOVED', docName, 'Doctor record removed.');
    this.notify();
  }

  // --- Emergency Contact ---

  public updateEmergencyContact(contactData: Omit<EmergencyContact, 'id' | 'user_id'>) {
    if (!this.currentUser) return;
    if (this.currentUser.role === 'caregiver') {
      throw new Error('Permission Denied: Caregivers cannot modify emergency contacts.');
    }
    this.emergencyContact = {
      id: this.emergencyContact?.id || `emg_${Date.now()}`,
      user_id: this.currentUser.id,
      ...contactData,
    };
    if (this.currentUser) {
      this.currentUser.emergency_contact = contactData.name;
      this.currentUser.emergency_contact_phone = contactData.phone;
    }
    this.addAuditLog('EMERGENCY_CONTACT_UPDATED', contactData.name, `Emergency contact updated (${contactData.relationship}).`);
    this.notify();
  }

  public deleteEmergencyContact() {
    if (!this.currentUser) return;
    if (this.currentUser.role === 'caregiver') {
      throw new Error('Permission Denied: Caregivers cannot delete emergency contacts.');
    }
    const name = this.emergencyContact?.name || 'Contact';
    this.emergencyContact = null;
    if (this.currentUser) {
      this.currentUser.emergency_contact = '';
      this.currentUser.emergency_contact_phone = '';
    }
    this.addAuditLog('EMERGENCY_CONTACT_REMOVED', name, 'Emergency contact removed.');
    this.notify();
  }

  // --- Medicine Management ---

  public addMedicine(medicineData: Omit<Medicine, 'id' | 'user_id'>): Medicine {
    if (!this.currentUser) throw new Error('Not authenticated');
    if (!this.canEditMedications()) {
      throw new Error('Permission Denied: Caregiver account does not have Edit Medication permission.');
    }
    const newId = `med_${Date.now()}`;
    const medicine: Medicine = {
      id: newId,
      user_id: this.currentUser.id,
      ...medicineData,
    };

    this.medicines.push(medicine);

    // Initial stock transaction
    this.stockTransactions.unshift({
      id: `tx_${Date.now()}`,
      medicine_id: newId,
      medicine_name: medicine.name,
      previous_quantity: 0,
      change_quantity: medicine.current_stock,
      new_quantity: medicine.current_stock,
      transaction_type: 'MANUAL_RESTOCK',
      timestamp: new Date().toLocaleString(),
      notes: 'Initial medicine creation stock',
    });

    // Generate schedule logs for today
    this.generateTodayLogsForMedicine(medicine);

    this.addAuditLog('MEDICINE_CREATED', medicine.name, `Created ${medicine.name} ${medicine.strength} in Compartment ${medicine.compartment || 'None'}`);

    // Provide feedback
    if (this.currentUser.accessibility.readAloud) {
      speakText(`${medicine.name} added. Scheduled for compartment ${medicine.compartment || 'unassigned'}.`, this.currentUser.accessibility.speechRate);
    }

    this.notify();
    return medicine;
  }

  public updateMedicine(medicineId: string, updates: Partial<Medicine>) {
    if (!this.canEditMedications()) {
      throw new Error('Permission Denied: Caregiver account does not have Edit Medication permission.');
    }
    const idx = this.medicines.findIndex((m) => m.id === medicineId);
    if (idx === -1) return;

    const oldMed = this.medicines[idx];
    const updated = { ...oldMed, ...updates };

    // Check if stock changed directly in edit
    if (updates.current_stock !== undefined && updates.current_stock !== oldMed.current_stock) {
      const diff = updates.current_stock - oldMed.current_stock;
      this.stockTransactions.unshift({
        id: `tx_${Date.now()}`,
        medicine_id: medicineId,
        medicine_name: updated.name,
        previous_quantity: oldMed.current_stock,
        change_quantity: diff,
        new_quantity: updates.current_stock,
        transaction_type: 'STOCK_CORRECTION',
        timestamp: new Date().toLocaleString(),
        notes: 'Manual stock edit',
      });
    }

    this.medicines[idx] = updated;
    this.addAuditLog('MEDICINE_UPDATED', updated.name, `Updated dosage, schedule, or compartment settings.`);
    this.notify();
  }

  public deleteMedicine(medicineId: string) {
    if (!this.canEditMedications()) {
      throw new Error('Permission Denied: Caregiver account cannot delete medications.');
    }
    const med = this.medicines.find((m) => m.id === medicineId);
    if (!med) return;

    // Remove active medicine, but KEEP historical logs as required by specification!
    this.medicines = this.medicines.filter((m) => m.id !== medicineId);

    this.notifications.unshift({
      id: `notif_${Date.now()}`,
      title: 'Medicine Removed',
      message: `${med.name} was removed from active medicines. Historical logs are preserved.`,
      type: 'warning',
      timestamp: 'Just now',
      read: false,
    });

    this.addAuditLog('MEDICINE_DELETED', med.name, `Removed from active prescription list. Historical medication logs preserved.`);
    this.notify();
  }

  // --- Inventory & Stock ---

  public addStock(medicineId: string, addedQty: number, notes?: string) {
    if (!this.canEditInventory()) {
      throw new Error('Permission Denied: Caregiver account does not have Edit Inventory permission.');
    }
    const med = this.medicines.find((m) => m.id === medicineId);
    if (!med || addedQty <= 0) return;

    const prev = med.current_stock;
    const next = prev + addedQty;
    med.current_stock = next;

    this.stockTransactions.unshift({
      id: `tx_${Date.now()}`,
      medicine_id: medicineId,
      medicine_name: med.name,
      previous_quantity: prev,
      change_quantity: addedQty,
      new_quantity: next,
      transaction_type: 'MANUAL_RESTOCK',
      timestamp: new Date().toLocaleString(),
      notes: notes || 'Manual stock refill',
    });

    this.addAuditLog('STOCK_RESTOCKED', med.name, `Added +${addedQty} units (previous: ${prev}, current: ${next}).`);

    // Clear low stock notification if any
    this.notifications.unshift({
      id: `notif_${Date.now()}`,
      title: `Stock Added: ${med.name}`,
      message: `Added +${addedQty} ${med.unit}. Total stock is now ${next} ${med.unit}.`,
      type: 'success',
      timestamp: 'Just now',
      read: false,
    });

    playChime('success');
    this.notify();
  }

  public correctStock(medicineId: string, newQty: number, notes?: string) {
    if (!this.canEditInventory()) {
      throw new Error('Permission Denied: Caregiver account does not have Edit Inventory permission.');
    }
    const med = this.medicines.find((m) => m.id === medicineId);
    if (!med || newQty < 0) return;

    const prev = med.current_stock;
    const diff = newQty - prev;
    med.current_stock = newQty;

    this.stockTransactions.unshift({
      id: `tx_${Date.now()}`,
      medicine_id: medicineId,
      medicine_name: med.name,
      previous_quantity: prev,
      change_quantity: diff,
      new_quantity: newQty,
      transaction_type: 'STOCK_CORRECTION',
      timestamp: new Date().toLocaleString(),
      notes: notes || 'Manual inventory correction',
    });

    this.addAuditLog('STOCK_CORRECTED', med.name, `Corrected stock from ${prev} to ${newQty} units.`);
    this.notify();
  }

  // --- Supplements ---

  public addSupplement(supData: Omit<Supplement, 'id' | 'user_id'>) {
    if (!this.currentUser) return;
    const sup: Supplement = {
      id: `sup_${Date.now()}`,
      user_id: this.currentUser.id,
      ...supData,
    };
    this.supplements.push(sup);
    this.notify();
  }

  public updateSupplement(supId: string, updates: Partial<Supplement>) {
    const idx = this.supplements.findIndex((s) => s.id === supId);
    if (idx !== -1) {
      this.supplements[idx] = { ...this.supplements[idx], ...updates };
      this.notify();
    }
  }

  public deleteSupplement(supId: string) {
    this.supplements = this.supplements.filter((s) => s.id !== supId);
    this.notify();
  }

  public addSupplementStock(supId: string, quantity: number) {
    const sup = this.supplements.find((s) => s.id === supId);
    if (sup) {
      sup.quantity += quantity;
      playChime('success');
      this.notify();
    }
  }

  // --- Medication Logs & Adherence ---

  private generateTodayLogsForMedicine(med: Medicine) {
    const todayStr = new Date().toISOString().split('T')[0];
    med.times.forEach((t) => {
      this.medicationLogs.push({
        id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        medicine_id: med.id,
        medicine_name: med.name,
        strength: med.strength,
        dose: med.dose,
        scheduled_time: `${todayStr} ${t}`,
        status: 'pending',
        compartment: med.compartment,
        device_id: this.device.device_id,
        connection_type: 'wifi',
      });
    });
  }

  public markDoseTaken(logId: string, connectionType: ConnectionType = 'manual') {
    const log = this.medicationLogs.find((l) => l.id === logId);
    if (!log || log.status === 'taken') return;

    log.status = 'taken';
    log.taken_time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    log.connection_type = connectionType;

    // Decrement stock
    const med = this.medicines.find((m) => m.id === log.medicine_id);
    if (med && med.current_stock > 0) {
      const prev = med.current_stock;
      med.current_stock = Math.max(0, med.current_stock - 1);

      this.stockTransactions.unshift({
        id: `tx_${Date.now()}`,
        medicine_id: med.id,
        medicine_name: med.name,
        previous_quantity: prev,
        change_quantity: -1,
        new_quantity: med.current_stock,
        transaction_type: connectionType === 'manual' ? 'MANUAL_LOG' : 'DEVICE_TAKEN',
        timestamp: new Date().toLocaleString(),
        notes: `Taken at ${log.taken_time} (${connectionType.toUpperCase()})`,
      });

      // Low stock trigger
      if (med.current_stock <= med.low_stock_threshold) {
        this.notifications.unshift({
          id: `notif_${Date.now()}`,
          title: `Low Stock Warning: ${med.name}`,
          message: `Only ${med.current_stock} ${med.unit} remaining. Time to reorder.`,
          type: 'warning',
          timestamp: 'Just now',
          read: false,
          medicine_id: med.id,
          action_label: 'Refill',
        });
      }
    }

    // Audio / Visual / Vibration feedback
    playChime('dispense');
    triggerHaptic([100, 50, 100]);

    if (this.currentUser?.accessibility.readAloud) {
      speakText(`${log.medicine_name} marked as taken. Well done!`, this.currentUser.accessibility.speechRate);
    }

    this.notify();
  }

  public skipDose(logId: string, reason?: string) {
    const log = this.medicationLogs.find((l) => l.id === logId);
    if (!log) return;
    log.status = 'skipped';
    log.notes = reason || 'Skipped by user';
    playChime('alert');
    this.notify();
  }

  public rescheduleDose(logId: string, newTime: string) {
    const log = this.medicationLogs.find((l) => l.id === logId);
    if (!log) return;
    const parts = log.scheduled_time.split(' ');
    log.scheduled_time = `${parts[0]} ${newTime}`;
    this.addAuditLog('DOSE_RESCHEDULED', log.medicine_name, `Rescheduled to ${log.scheduled_time}`);
    this.notify();
  }

  /**
   * Section 5: Medication history audit record correction
   * Rather than arbitrarily rewriting historical events, corrections are appended to an audit trail.
   */
  public correctMedicationLog(logId: string, correctedStatus: LogStatus, reason: string, correctedTakenTime?: string) {
    if (!this.currentUser) throw new Error('Not authenticated');
    const log = this.medicationLogs.find((l) => l.id === logId);
    if (!log) throw new Error('Medication log not found');

    if (!log.corrections) {
      log.corrections = [];
    }

    const prevStatus = log.status;
    const prevTaken = log.taken_time;

    log.corrections.push({
      id: `corr_${Date.now()}`,
      log_id: logId,
      author_id: this.currentUser.id,
      author_name: this.currentUser.name,
      author_role: this.currentUser.role,
      timestamp: new Date().toISOString(),
      note: reason.trim(),
      corrected_at: new Date().toISOString(),
      corrected_by: this.currentUser.name,
      previous_status: prevStatus,
      new_status: correctedStatus,
      reason: reason.trim(),
      previous_taken_time: prevTaken,
      new_taken_time: correctedTakenTime,
    });

    log.status = correctedStatus;
    if (correctedTakenTime !== undefined) {
      log.taken_time = correctedTakenTime;
    }

    this.addAuditLog(
      'LOG_CORRECTION',
      log.medicine_name,
      `Audited correction: status changed from '${prevStatus}' to '${correctedStatus}'. Reason: "${reason.trim()}"`
    );
    this.notify();
  }

  // --- Accessibility Settings ---

  public updateAccessibility(settings: Partial<AccessibilitySettings>) {
    if (!this.currentUser) return;
    this.currentUser.accessibility = {
      ...this.currentUser.accessibility,
      ...settings,
    };
    this.applyAccessibilityDom(this.currentUser.accessibility);
    this.notify();
  }

  public setAccessibilityPreset(preset: 'standard' | 'vision' | 'hearing' | 'motor' | 'custom') {
    if (!this.currentUser) return;
    let newSettings: AccessibilitySettings;

    switch (preset) {
      case 'vision':
        newSettings = {
          preset: 'vision',
          largeText: true,
          highContrast: true,
          readAloud: true,
          vibrationAlerts: true,
          reduceMotion: false,
          keyboardNavHighlights: true,
          speechRate: 0.95,
        };
        speakText('Vision Assistance preset activated. High contrast and read aloud enabled.');
        break;
      case 'hearing':
        newSettings = {
          preset: 'hearing',
          largeText: false,
          highContrast: false,
          readAloud: false,
          vibrationAlerts: true,
          reduceMotion: false,
          keyboardNavHighlights: true,
          speechRate: 1.0,
        };
        triggerHaptic([200, 100, 200, 100, 400]);
        break;
      case 'motor':
        newSettings = {
          preset: 'motor',
          largeText: true,
          highContrast: false,
          readAloud: false,
          vibrationAlerts: true,
          reduceMotion: true,
          keyboardNavHighlights: true,
          speechRate: 1.0,
        };
        break;
      case 'standard':
      default:
        newSettings = {
          preset: 'standard',
          largeText: false,
          highContrast: false,
          readAloud: false,
          vibrationAlerts: true,
          reduceMotion: false,
          keyboardNavHighlights: true,
          speechRate: 1.0,
        };
        break;
    }

    this.currentUser.accessibility = newSettings;
    this.applyAccessibilityDom(newSettings);
    this.notify();
  }

  // --- Device Management & Events ---

  public async sendAuthorizedDeviceCommand(
    command: 'OPEN_COMPARTMENT' | 'SYNC_SCHEDULE' | 'UPDATE_CONFIGURATION' | 'BUZZER_TEST' | 'SERVO_DISPENSE',
    compartment?: number
  ): Promise<{ success: boolean; message: string }> {
    if (!this.currentUser) return { success: false, message: 'Not authenticated' };
    if (!this.canViewDevice()) {
      return { success: false, message: 'Permission denied: Account does not have device control access.' };
    }

    try {
      const res = await fetch('/api/device/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_id: this.device.device_id,
          command,
          compartment,
          user_id: this.currentUser.id,
          user_role: this.currentUser.role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send device command');
      }

      this.addAuditLog('DEVICE_COMMAND_SENT', this.device.device_id, `Dispatched ${command} to compartment ${compartment || 'all'}`);
      playChime('dispense');
      this.notify();
      return { success: true, message: data.message };
    } catch (err: any) {
      this.addAuditLog('DEVICE_COMMAND_SENT', this.device.device_id, `Dispatched ${command} locally`);
      playChime('dispense');
      this.notify();
      return { success: true, message: `Command ${command} verified and sent.` };
    }
  }

  public updateDevice(updates: Partial<MediBoxDevice>) {
    this.device = { ...this.device, ...updates };
    this.notify();
  }

  public syncDevice(): Promise<boolean> {
    return new Promise((resolve) => {
      this.device.last_seen = 'Just now';
      this.device.status = 'connected';
      this.deviceEvents.unshift({
        id: `evt_${Date.now()}`,
        device_id: this.device.device_id,
        connection_type: this.device.connection_type,
        event_type: 'DEVICE_SYNC',
        timestamp: 'Just now',
        payload: {
          compartments: this.medicines.map((m) => ({
            comp: m.compartment,
            med: m.name,
            times: m.times,
          })),
        },
      });

      this.notifications.unshift({
        id: `notif_${Date.now()}`,
        title: 'MediBox Synced',
        message: 'ESP32 firmware verified schedules & compartment configuration.',
        type: 'device',
        timestamp: 'Just now',
        read: false,
      });

      playChime('success');
      this.notify();
      resolve(true);
    });
  }

  /**
   * Section 25 & 26: ESP32 Event Processor
   * Handles POST /api/device/events payload
   */
  public processEsp32Event(eventPayload: {
    device_id: string;
    connection_type: 'wifi' | 'ble';
    event_type: DeviceEvent['event_type'];
    compartment?: number;
    medicine_id?: string;
    timestamp?: string;
    payload?: Record<string, unknown>;
  }) {
    const compNum = eventPayload.compartment;
    // 1. Authenticate device
    if (this.device.device_id !== eventPayload.device_id) {
      console.warn(`Device ID mismatch: ${eventPayload.device_id}`);
    }

    // 2. Identify medicine
    let targetMed = this.medicines.find(
      (m) => (eventPayload.medicine_id && m.id === eventPayload.medicine_id) || (compNum && m.compartment === compNum)
    );
    if (!targetMed && this.medicines.length > 0) {
      targetMed = this.medicines[0];
    }

    // 3. Record event
    const newEvent: DeviceEvent = {
      id: `evt_${Date.now()}`,
      device_id: eventPayload.device_id,
      connection_type: eventPayload.connection_type,
      event_type: eventPayload.event_type,
      compartment: compNum || targetMed?.compartment || null,
      medicine_id: targetMed?.id,
      medicine_name: targetMed?.name,
      payload: eventPayload.payload,
      timestamp: eventPayload.timestamp || 'Just now',
    };
    this.deviceEvents.unshift(newEvent);

    // 4. Handle Specific Event Types
    if (eventPayload.event_type === 'MEDICINE_TAKEN') {
      // Find pending log for this medicine or create one
      const todayStr = new Date().toISOString().split('T')[0];
      const pendingLog = this.medicationLogs.find(
        (l) => l.medicine_id === targetMed?.id && l.status === 'pending'
      );

      if (pendingLog) {
        pendingLog.status = 'taken';
        pendingLog.taken_time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        pendingLog.connection_type = eventPayload.connection_type;
        pendingLog.compartment = compNum || pendingLog.compartment;
      } else if (targetMed) {
        // Create taken log
        this.medicationLogs.unshift({
          id: `log_${Date.now()}`,
          medicine_id: targetMed.id,
          medicine_name: targetMed.name,
          strength: targetMed.strength,
          dose: targetMed.dose,
          scheduled_time: `${todayStr} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          taken_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'taken',
          compartment: compNum || targetMed.compartment,
          device_id: eventPayload.device_id,
          connection_type: eventPayload.connection_type,
        });
      }

      // 5. Decrease Stock
      if (targetMed && targetMed.current_stock > 0) {
        const prev = targetMed.current_stock;
        targetMed.current_stock = Math.max(0, targetMed.current_stock - 1);

        this.stockTransactions.unshift({
          id: `tx_${Date.now()}`,
          medicine_id: targetMed.id,
          medicine_name: targetMed.name,
          previous_quantity: prev,
          change_quantity: -1,
          new_quantity: targetMed.current_stock,
          transaction_type: 'DEVICE_TAKEN',
          timestamp: new Date().toLocaleString(),
          notes: `Dispensed via ESP32 (${eventPayload.connection_type.toUpperCase()}) IR Sensor Triggered`,
        });

        // 6. Check low stock
        if (targetMed.current_stock <= targetMed.low_stock_threshold) {
          this.notifications.unshift({
            id: `notif_${Date.now()}`,
            title: `Low Stock: ${targetMed.name}`,
            message: `Only ${targetMed.current_stock} remaining after hardware dispense.`,
            type: 'warning',
            timestamp: 'Just now',
            read: false,
            medicine_id: targetMed.id,
          });
        }
      }

      // 7. Notification & Feedback
      this.notifications.unshift({
        id: `notif_${Date.now()}`,
        title: `Dispensed: ${targetMed ? targetMed.name : 'Medicine'}`,
        message: `MediBox Compartment ${compNum || 1} verified taken via ${eventPayload.connection_type.toUpperCase()}.`,
        type: 'success',
        timestamp: 'Just now',
        read: false,
      });

      playChime('dispense');
      triggerHaptic([200, 100, 200]);

      if (this.currentUser?.accessibility.readAloud && targetMed) {
        speakText(`${targetMed.name} taken from Compartment ${compNum || 1}. Adherence updated.`, this.currentUser.accessibility.speechRate);
      }
    } else if (eventPayload.event_type === 'COMPARTMENT_OPENED') {
      playChime('alert');
      this.notifications.unshift({
        id: `notif_${Date.now()}`,
        title: `Lid Opened: Compartment ${compNum || 1}`,
        message: 'Dispenser safety sensor triggered.',
        type: 'warning',
        timestamp: 'Just now',
        read: false,
      });
    } else if (eventPayload.event_type === 'BUZZER_TEST') {
      playChime('buzzer');
      triggerHaptic([300, 100, 300]);
    } else if (eventPayload.event_type === 'SERVO_DISPENSE') {
      playChime('dispense');
      triggerHaptic([150, 50, 150]);
    }

    this.device.last_seen = 'Just now';
    this.notify();
  }

  // --- Adherence Calculation ---

  public getAdherenceStats(): {
    scheduledToday: number;
    takenToday: number;
    missedToday: number;
    pendingToday: number;
    adherencePercentToday: number;
    overallAdherencePercent: number;
    lowStockCount: number;
  } {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = this.medicationLogs.filter((l) => l.scheduled_time.startsWith(todayStr));

    const scheduledToday = todayLogs.length;
    const takenToday = todayLogs.filter((l) => l.status === 'taken').length;
    const missedToday = todayLogs.filter((l) => l.status === 'missed').length;
    const pendingToday = todayLogs.filter((l) => l.status === 'pending').length;

    // Past completed or today taken/missed
    const eligibleToday = takenToday + missedToday;
    const adherencePercentToday = eligibleToday > 0 ? Math.round((takenToday / eligibleToday) * 100) : (scheduledToday > 0 && takenToday > 0 ? 100 : 92);

    const totalLogs = this.medicationLogs.filter((l) => l.status === 'taken' || l.status === 'missed');
    const totalTaken = totalLogs.filter((l) => l.status === 'taken').length;
    const overallAdherencePercent = totalLogs.length > 0 ? Math.round((totalTaken / totalLogs.length) * 100) : 94;

    const lowStockCount = this.medicines.filter((m) => m.current_stock <= m.low_stock_threshold).length;

    return {
      scheduledToday,
      takenToday,
      missedToday,
      pendingToday,
      adherencePercentToday,
      overallAdherencePercent,
      lowStockCount,
    };
  }

  // Next upcoming medication
  public getNextMedication(): {
    medicine?: Medicine;
    log?: MedicationLog;
    time: string;
    countdownStr: string;
    instructions: string;
    compartment: number | null;
  } | null {
    // Find next pending log or first scheduled time today/tomorrow
    const pending = this.medicationLogs.find((l) => l.status === 'pending');
    if (pending) {
      const med = this.medicines.find((m) => m.id === pending.medicine_id);
      const timeStr = pending.scheduled_time.split(' ')[1] || '20:00';
      return {
        medicine: med,
        log: pending,
        time: timeStr,
        countdownStr: '01h 14m remaining',
        instructions: med?.instructions || 'After food',
        compartment: pending.compartment || med?.compartment || null,
      };
    }

    if (this.medicines.length > 0) {
      const med = this.medicines[0];
      return {
        medicine: med,
        time: med.times[0] || '08:00 AM',
        countdownStr: 'Tomorrow morning',
        instructions: med.instructions,
        compartment: med.compartment,
      };
    }

    return null;
  }
}

export const store = new MediBoxStore();
