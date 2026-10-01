-- ====================================================================
-- MediBox Production-Grade Supabase & PostgreSQL Row-Level Security (RLS)
-- Healthcare IoT Medication Management Platform
-- Conforms to University Medical Device Hackathon 2026 Security Standards
-- ====================================================================

-- Enable UUID extension if not already available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. ENUMS & CORE TYPES
-- --------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('patient', 'caregiver', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE log_status AS ENUM ('taken', 'missed', 'skipped', 'pending');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE connection_type AS ENUM ('wifi', 'ble', 'manual', 'simulated');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- --------------------------------------------------------------------
-- 2. USERS & PROFILES TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'patient',
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    date_of_birth DATE,
    address TEXT,
    preferred_language TEXT DEFAULT 'English',
    email_verified BOOLEAN DEFAULT FALSE,
    emergency_contact TEXT,
    emergency_contact_phone TEXT,
    caregiver_access_code TEXT UNIQUE,
    accessibility JSONB DEFAULT '{"preset": "standard", "largeText": false, "highContrast": false, "readAloud": false, "vibrationAlerts": true, "reduceMotion": false, "keyboardNavHighlights": true, "speechRate": 1.0}'::jsonb,
    is_disabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 3. CAREGIVER DELEGATION & PERMISSIONS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.caregiver_delegations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    caregiver_email TEXT NOT NULL,
    caregiver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    can_view_medication BOOLEAN NOT NULL DEFAULT TRUE,
    can_view_adherence BOOLEAN NOT NULL DEFAULT TRUE,
    can_view_inventory BOOLEAN NOT NULL DEFAULT TRUE,
    can_view_device BOOLEAN NOT NULL DEFAULT TRUE,
    can_edit_medication BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_inventory BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'revoked')) DEFAULT 'pending',
    invited_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (patient_id, caregiver_email)
);

-- --------------------------------------------------------------------
-- 4. MEDICINES TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medicines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    brand TEXT,
    generic_name TEXT,
    type TEXT NOT NULL,
    strength TEXT NOT NULL,
    dose TEXT NOT NULL,
    unit TEXT NOT NULL,
    frequency TEXT NOT NULL,
    times JSONB NOT NULL DEFAULT '[]'::jsonb,
    start_date DATE NOT NULL,
    end_date DATE,
    instructions TEXT NOT NULL,
    initial_stock INTEGER NOT NULL CHECK (initial_stock >= 0),
    current_stock INTEGER NOT NULL CHECK (current_stock >= 0),
    low_stock_threshold INTEGER NOT NULL DEFAULT 5,
    daily_usage INTEGER NOT NULL DEFAULT 1,
    compartment INTEGER CHECK (compartment BETWEEN 1 AND 6),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 5. SUPPLEMENTS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.supplements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    dosage TEXT NOT NULL,
    unit TEXT NOT NULL,
    frequency TEXT NOT NULL,
    schedule_time TIME NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity >= 0),
    low_stock_threshold INTEGER NOT NULL DEFAULT 5,
    start_date DATE NOT NULL,
    end_date DATE,
    reminder_enabled BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 6. STOCK TRANSACTIONS (AUDIT TRAIL)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
    medicine_name TEXT NOT NULL,
    previous_quantity INTEGER NOT NULL,
    change_quantity INTEGER NOT NULL,
    new_quantity INTEGER NOT NULL,
    transaction_type TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 7. MEDICATION LOGS & CLINICAL CORRECTIONS (IMMUTABLE EVENT AUDIT)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medication_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
    medicine_name TEXT NOT NULL,
    strength TEXT NOT NULL,
    dose TEXT NOT NULL,
    scheduled_time TIMESTAMPTZ NOT NULL,
    taken_time TIMESTAMPTZ,
    status log_status NOT NULL DEFAULT 'pending',
    compartment INTEGER,
    device_id TEXT NOT NULL,
    connection_type connection_type NOT NULL DEFAULT 'wifi',
    is_sensor_verified BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Corrections table preserves original device events without silent rewriting
CREATE TABLE IF NOT EXISTS public.medication_log_corrections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    log_id UUID NOT NULL REFERENCES public.medication_logs(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id),
    author_role TEXT NOT NULL,
    correction_type TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 8. DOCTOR & EMERGENCY CONTACTS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    hospital TEXT NOT NULL,
    hospital_phone TEXT,
    address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.emergency_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    phone TEXT NOT NULL,
    secondary_phone TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 9. ESP32 MEDIBOX HARDWARE DEVICES & EVENT LOG
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    device_name TEXT NOT NULL,
    device_id TEXT NOT NULL UNIQUE, -- e.g. "MEDIBOX-001"
    device_secret_hash TEXT NOT NULL, -- SHA-256 hash of device secret
    connection_type TEXT DEFAULT 'wifi',
    battery INTEGER DEFAULT 100,
    status TEXT NOT NULL DEFAULT 'offline',
    last_seen TIMESTAMPTZ,
    firmware_version TEXT DEFAULT 'v2.4.1',
    temp_c NUMERIC(4,1) DEFAULT 23.0,
    compartments_count INTEGER DEFAULT 6,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.device_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id TEXT NOT NULL REFERENCES public.devices(device_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    connection_type TEXT NOT NULL,
    event_type TEXT NOT NULL,
    compartment INTEGER,
    medicine_id UUID,
    payload JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 10. SYSTEM AUDIT LOG TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_id UUID NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    details TEXT NOT NULL,
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ====================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caregiver_delegations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medication_log_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- SECURITY HELPER FUNCTIONS
-- --------------------------------------------------------------------

-- Check if current authenticated user has an admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin' AND NOT is_disabled
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if current authenticated user is an authorized caregiver for a patient
CREATE OR REPLACE FUNCTION public.is_caregiver_for(patient_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.caregiver_delegations
        WHERE patient_id = patient_uuid 
          AND caregiver_id = auth.uid() 
          AND status = 'accepted'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check specific caregiver permissions
CREATE OR REPLACE FUNCTION public.caregiver_has_permission(patient_uuid UUID, permission_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.caregiver_delegations
        WHERE patient_id = patient_uuid
          AND caregiver_id = auth.uid()
          AND status = 'accepted'
          AND (
            (permission_name = 'view_medication' AND can_view_medication) OR
            (permission_name = 'view_adherence' AND can_view_adherence) OR
            (permission_name = 'view_inventory' AND can_view_inventory) OR
            (permission_name = 'view_device' AND can_view_device) OR
            (permission_name = 'edit_medication' AND can_edit_medication) OR
            (permission_name = 'edit_inventory' AND can_edit_inventory)
          )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------------------
-- PROFILES POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Users can view own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Admins can view basic profile status for governance (cannot view clinical data)
CREATE POLICY "Admins can view account status" 
    ON public.profiles FOR SELECT 
    USING (public.is_admin());

CREATE POLICY "Admins can update account disabled status" 
    ON public.profiles FOR UPDATE 
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- CAREGIVER DELEGATION POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Patients manage own caregiver invitations" 
    ON public.caregiver_delegations FOR ALL 
    USING (auth.uid() = patient_id)
    WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Caregivers can view invitations sent to their email or id" 
    ON public.caregiver_delegations FOR SELECT 
    USING (caregiver_id = auth.uid() OR caregiver_email = auth.jwt() ->> 'email');

-- --------------------------------------------------------------------
-- MEDICINES POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Patients can view own medicines" 
    ON public.medicines FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Authorized caregivers can view patient medicines" 
    ON public.medicines FOR SELECT 
    USING (public.caregiver_has_permission(user_id, 'view_medication'));

CREATE POLICY "Patients can create own medicines" 
    ON public.medicines FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authorized caregivers can create medicines if granted" 
    ON public.medicines FOR INSERT 
    WITH CHECK (public.caregiver_has_permission(user_id, 'edit_medication'));

CREATE POLICY "Patients can update own medicines" 
    ON public.medicines FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authorized caregivers can update medicines if granted" 
    ON public.medicines FOR UPDATE 
    USING (public.caregiver_has_permission(user_id, 'edit_medication'))
    WITH CHECK (public.caregiver_has_permission(user_id, 'edit_medication'));

CREATE POLICY "Patients can delete own medicines" 
    ON public.medicines FOR DELETE 
    USING (auth.uid() = user_id);

-- --------------------------------------------------------------------
-- SUPPLEMENTS POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Patients can manage own supplements" 
    ON public.supplements FOR ALL 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Caregivers can view supplements if view_medication granted" 
    ON public.supplements FOR SELECT 
    USING (public.caregiver_has_permission(user_id, 'view_medication'));

-- --------------------------------------------------------------------
-- STOCK TRANSACTIONS (INVENTORY AUDIT) POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Patients can view stock audit" 
    ON public.stock_transactions FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Caregivers can view stock audit if view_inventory granted" 
    ON public.stock_transactions FOR SELECT 
    USING (public.caregiver_has_permission(user_id, 'view_inventory'));

CREATE POLICY "Patients and authorized caregivers can create stock transactions" 
    ON public.stock_transactions FOR INSERT 
    WITH CHECK (auth.uid() = user_id OR public.caregiver_has_permission(user_id, 'edit_inventory'));

-- Immutability: Stock transactions cannot be casually updated or deleted
CREATE POLICY "Stock transactions cannot be edited" 
    ON public.stock_transactions FOR UPDATE 
    USING (FALSE);

CREATE POLICY "Stock transactions cannot be deleted" 
    ON public.stock_transactions FOR DELETE 
    USING (FALSE);

-- --------------------------------------------------------------------
-- MEDICATION LOGS (EVENT INTEGRITY) POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Patients can view own medication logs" 
    ON public.medication_logs FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Caregivers can view logs if view_adherence granted" 
    ON public.medication_logs FOR SELECT 
    USING (public.caregiver_has_permission(user_id, 'view_adherence'));

CREATE POLICY "Patients can insert medication logs" 
    ON public.medication_logs FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

-- Genuine sensor logs cannot be deleted or rewritten
CREATE POLICY "Medication logs cannot be deleted by users" 
    ON public.medication_logs FOR DELETE 
    USING (FALSE);

-- --------------------------------------------------------------------
-- CLINICAL CORRECTIONS POLICIES (AUDIT RECORD PRESERVATION)
-- --------------------------------------------------------------------
CREATE POLICY "Patients and caregivers can view corrections" 
    ON public.medication_log_corrections FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM public.medication_logs l
            WHERE l.id = log_id AND (l.user_id = auth.uid() OR public.is_caregiver_for(l.user_id))
        )
    );

CREATE POLICY "Patients and caregivers can append corrections" 
    ON public.medication_log_corrections FOR INSERT 
    WITH CHECK (
        author_id = auth.uid() AND
        EXISTS (
            SELECT 1 FROM public.medication_logs l
            WHERE l.id = log_id AND (l.user_id = auth.uid() OR public.is_caregiver_for(l.user_id))
        )
    );

-- --------------------------------------------------------------------
-- DOCTOR & EMERGENCY CONTACTS POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Patients have exclusive control over doctor contact records" 
    ON public.doctors FOR ALL 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Caregivers can view emergency contacts in case of urgent need" 
    ON public.emergency_contacts FOR SELECT 
    USING (auth.uid() = user_id OR public.is_caregiver_for(user_id));

CREATE POLICY "Patients have exclusive write access to emergency contacts" 
    ON public.emergency_contacts FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Patients can update emergency contacts" 
    ON public.emergency_contacts FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Patients can delete emergency contacts" 
    ON public.emergency_contacts FOR DELETE 
    USING (auth.uid() = user_id);

-- --------------------------------------------------------------------
-- ESP32 DEVICE POLICIES & OWNERSHIP
-- --------------------------------------------------------------------
CREATE POLICY "Patients can view own devices" 
    ON public.devices FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Caregivers can view devices if view_device granted" 
    ON public.devices FOR SELECT 
    USING (public.caregiver_has_permission(user_id, 'view_device'));

CREATE POLICY "Patients can update own device settings" 
    ON public.devices FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view device fleet health" 
    ON public.devices FOR SELECT 
    USING (public.is_admin());

CREATE POLICY "Patients can view device events" 
    ON public.device_events FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Caregivers can view device events if view_device granted" 
    ON public.device_events FOR SELECT 
    USING (public.caregiver_has_permission(user_id, 'view_device'));

-- --------------------------------------------------------------------
-- AUDIT LOGS POLICIES
-- --------------------------------------------------------------------
CREATE POLICY "Users can view audit logs related to their account" 
    ON public.audit_logs FOR SELECT 
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "System can record audit logs" 
    ON public.audit_logs FOR INSERT 
    WITH CHECK (actor_id = auth.uid());

CREATE POLICY "Audit logs are strictly append-only" 
    ON public.audit_logs FOR UPDATE 
    USING (FALSE);

CREATE POLICY "Audit logs cannot be deleted" 
    ON public.audit_logs FOR DELETE 
    USING (FALSE);
