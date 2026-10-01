export type MedicineType = 'tablet' | 'capsule' | 'syrup' | 'drops' | 'injection' | 'other';
export type FoodInstruction = 'Before food' | 'After food' | 'With food' | 'Empty stomach' | 'No food restriction';
export type LogStatus = 'taken' | 'missed' | 'skipped' | 'pending';
export type ConnectionType = 'wifi' | 'ble' | 'manual' | 'simulated';
export type DeviceEventType = 
  | 'MEDICINE_TAKEN'
  | 'COMPARTMENT_OPENED'
  | 'COMPARTMENT_CLOSED'
  | 'SENSOR_TRIGGERED'
  | 'DEVICE_STATUS'
  | 'LOW_STOCK_WARN'
  | 'BUZZER_TEST'
  | 'SERVO_DISPENSE'
  | 'MISSED_DOSE_ALERT'
  | 'DEVICE_SYNC';

export type UserRole = 'patient' | 'caregiver' | 'admin';

export interface CaregiverPermissions {
  view_medication: boolean;
  view_adherence: boolean;
  view_inventory: boolean;
  view_device: boolean;
  edit_medication: boolean;
  edit_inventory: boolean;
}

export interface CaregiverInvitation {
  id: string;
  patient_id: string;
  patient_name: string;
  caregiver_email: string;
  permissions: CaregiverPermissions;
  status: 'pending' | 'accepted' | 'revoked';
  invited_at: string;
  accepted_at?: string;
}

export interface LogCorrection {
  id: string;
  log_id: string;
  author_id?: string;
  author_name?: string;
  author_role?: 'patient' | 'caregiver' | 'admin';
  timestamp?: string;
  note?: string;
  correction_type?: 'DOSE_NOT_CONSUMED' | 'DELAYED_INTAKE' | 'ADVERSE_REACTION' | 'WRONG_PILL' | 'CLINICAL_NOTE' | string;
  corrected_at?: string;
  corrected_by?: string;
  previous_status?: LogStatus;
  new_status?: LogStatus;
  reason?: string;
  previous_taken_time?: string;
  new_taken_time?: string;
}

export interface AuditLogEntry {
  id: string;
  user_id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  resource: string;
  details: string;
  timestamp: string;
  ip_address?: string;
  device_id?: string;
}

export interface AccessibilitySettings {
  preset: 'standard' | 'vision' | 'hearing' | 'motor' | 'custom';
  largeText: boolean;
  highContrast: boolean;
  readAloud: boolean;
  vibrationAlerts: boolean;
  reduceMotion: boolean;
  keyboardNavHighlights: boolean;
  speechRate: number; // 0.8 - 1.2
}

export interface UserProfile {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  preferred_language: string;
  email_verified: boolean;
  emergency_contact: string;
  emergency_contact_phone: string;
  caregiver_access_code?: string;
  caregivers?: CaregiverInvitation[];
  accessibility: AccessibilitySettings;
  created_at: string;
  is_disabled?: boolean;
  photo_url?: string;
  patient_name?: string;
}

export interface Doctor {
  id: string;
  user_id: string;
  name: string;
  specialty: string;
  phone: string;
  email: string;
  hospital: string;
  hospital_phone?: string;
  address: string;
  notes: string;
}

export interface EmergencyContact {
  id: string;
  user_id: string;
  name: string;
  relationship: string;
  phone: string;
  secondary_phone?: string;
  notes: string;
}

export interface Medicine {
  id: string;
  user_id: string;
  name: string;
  brand: string;
  generic_name: string;
  type: MedicineType;
  strength: string;
  dose: string;
  unit: string;
  frequency: string; // e.g. "2 times/day", "Once daily"
  times: string[]; // ["08:00", "20:00"]
  start_date: string;
  end_date: string;
  instructions: FoodInstruction | string;
  initial_stock: number;
  current_stock: number;
  low_stock_threshold: number;
  daily_usage: number;
  compartment: number | null; // 1 to 6
  notes?: string;
}

export interface Supplement {
  id: string;
  user_id: string;
  name: string;
  dosage: string;
  unit: string;
  frequency: string;
  schedule_time: string;
  quantity: number;
  low_stock_threshold: number;
  start_date: string;
  end_date: string;
  reminder_enabled: boolean;
  notes?: string;
}

export interface StockTransaction {
  id: string;
  medicine_id: string;
  medicine_name: string;
  previous_quantity: number;
  change_quantity: number; // +20 or -1
  new_quantity: number;
  transaction_type: 'MANUAL_RESTOCK' | 'DEVICE_TAKEN' | 'MANUAL_LOG' | 'STOCK_CORRECTION';
  timestamp: string;
  notes?: string;
}

export interface MedicationLog {
  id: string;
  medicine_id: string;
  medicine_name: string;
  strength: string;
  dose: string;
  scheduled_time: string;
  taken_time?: string;
  status: LogStatus;
  compartment: number | null;
  device_id: string;
  connection_type: ConnectionType;
  notes?: string;
  is_sensor_verified?: boolean;
  corrections?: LogCorrection[];
}

export interface MediBoxDevice {
  id: string;
  user_id: string;
  device_name: string;
  device_id: string; // e.g. "MEDIBOX-001"
  device_secret?: string; // Secret authentication token
  connection_type: 'wifi' | 'ble';
  battery: number; // percentage
  status: 'connected' | 'offline';
  last_seen: string;
  firmware_version: string;
  temp_c: number;
  compartments_count: number;
  wifi_ssid?: string;
  wifi_signal_dbm?: number;
  ble_mac?: string;
}

export interface DeviceEvent {
  id: string;
  device_id: string;
  connection_type: 'wifi' | 'ble';
  event_type: DeviceEventType;
  compartment?: number | null;
  medicine_id?: string;
  medicine_name?: string;
  payload?: Record<string, unknown>;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'reminder' | 'warning' | 'device' | 'success' | 'emergency';
  timestamp: string;
  read: boolean;
  medicine_id?: string;
  action_label?: string;
}
