import { getGoogleAccessToken, authorizeGoogleWorkspace } from './firebase';
import { Medicine, Doctor } from '../types';

export interface GoogleCalendarItem {
  id: string;
  summary: string;
  description?: string;
  primary?: boolean;
  backgroundColor?: string;
  foregroundColor?: string;
  timeZone?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  htmlLink?: string;
  status?: string;
  colorId?: string;
  recurrence?: string[];
  extendedProperties?: {
    private?: {
      source?: string;
      medicineId?: string;
      compartment?: string;
    };
  };
}

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

/**
 * Fetch all calendars accessible by the authenticated user
 */
export async function listGoogleCalendars(): Promise<GoogleCalendarItem[]> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const response = await fetch(`${CALENDAR_API_BASE}/users/me/calendarList`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('TOKEN_EXPIRED');
    }
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Failed to fetch calendars (${response.status})`);
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * List events from a given calendar (default: primary)
 */
export async function listGoogleCalendarEvents(
  calendarId: string = 'primary',
  options?: {
    timeMin?: string;
    timeMax?: string;
    maxResults?: number;
    q?: string;
  }
): Promise<GoogleCalendarEvent[]> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const url = new URL(`${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`);
  url.searchParams.set('singleEvents', 'true');
  url.searchParams.set('orderBy', 'startTime');
  url.searchParams.set('maxResults', String(options?.maxResults || 50));

  if (options?.timeMin) {
    url.searchParams.set('timeMin', options.timeMin);
  } else {
    // Default to start of today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    url.searchParams.set('timeMin', startOfToday.toISOString());
  }

  if (options?.timeMax) {
    url.searchParams.set('timeMax', options.timeMax);
  }

  if (options?.q) {
    url.searchParams.set('q', options.q);
  }

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('TOKEN_EXPIRED');
    }
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Failed to fetch calendar events (${response.status})`);
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * Create a new event on a Google Calendar
 */
export async function createGoogleCalendarEvent(
  calendarId: string = 'primary',
  eventPayload: {
    summary: string;
    description?: string;
    location?: string;
    start: { dateTime: string; timeZone?: string } | { date: string };
    end: { dateTime: string; timeZone?: string } | { date: string };
    recurrence?: string[];
    reminders?: {
      useDefault: boolean;
      overrides?: { method: 'popup' | 'email'; minutes: number }[];
    };
    extendedProperties?: {
      private?: Record<string, string>;
    };
  }
): Promise<GoogleCalendarEvent> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const response = await fetch(`${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(eventPayload),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('TOKEN_EXPIRED');
    }
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Failed to create calendar event (${response.status})`);
  }

  return response.json();
}

/**
 * Delete an event from Google Calendar (MUST be preceded by explicit confirmation)
 */
export async function deleteGoogleCalendarEvent(
  calendarId: string = 'primary',
  eventId: string
): Promise<void> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const response = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok && response.status !== 404) {
    if (response.status === 401) {
      throw new Error('TOKEN_EXPIRED');
    }
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Failed to delete calendar event (${response.status})`);
  }
}

/**
 * Sync an active medicine's schedule slots to Google Calendar
 */
export async function syncMedicineScheduleToCalendar(
  medicine: Medicine,
  targetDateStr?: string,
  calendarId: string = 'primary'
): Promise<GoogleCalendarEvent[]> {
  const results: GoogleCalendarEvent[] = [];
  const baseDate = targetDateStr ? new Date(targetDateStr) : new Date();
  const dateFormatted = baseDate.toISOString().split('T')[0];

  for (const timeStr of medicine.times) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const startDateTime = new Date(baseDate);
    startDateTime.setHours(hours, minutes, 0, 0);

    const endDateTime = new Date(startDateTime.getTime() + 15 * 60000); // 15 mins window

    const eventPayload = {
      summary: `💊 MediBox: Take ${medicine.name} (${medicine.strength})`,
      description: [
        `Medication: ${medicine.name} (${medicine.brand || medicine.generic_name || 'Rx'})`,
        `Dosage: ${medicine.dose}`,
        `Instructions: ${medicine.instructions}`,
        medicine.compartment ? `Dispenser Slot: Compartment #${medicine.compartment}` : 'Dispenser: Manual / Bottle',
        `Current Stock: ${medicine.current_stock} ${medicine.unit} left`,
        `Automated reminder from MediBox Healthcare Companion.`,
      ].join('\n'),
      location: medicine.compartment ? `MediBox Slot #${medicine.compartment}` : 'Home Medicine Cabinet',
      start: {
        dateTime: startDateTime.toISOString(),
      },
      end: {
        dateTime: endDateTime.toISOString(),
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup' as const, minutes: 10 },
          { method: 'popup' as const, minutes: 0 },
        ],
      },
      extendedProperties: {
        private: {
          source: 'medibox',
          medicineId: medicine.id,
          compartment: String(medicine.compartment || ''),
        },
      },
    };

    const event = await createGoogleCalendarEvent(calendarId, eventPayload);
    results.push(event);
  }

  return results;
}

/**
 * Sync a doctor appointment to Google Calendar
 */
export async function syncDoctorAppointmentToCalendar(
  doctor: Doctor,
  appointmentDate: string,
  notes?: string,
  calendarId: string = 'primary'
): Promise<GoogleCalendarEvent> {
  const startDateTime = new Date(appointmentDate);
  const endDateTime = new Date(startDateTime.getTime() + 45 * 60000); // 45 min consultation

  const eventPayload = {
    summary: `🩺 Dr. Appointment: ${doctor.name} (${doctor.specialty || 'General Practitioner'})`,
    description: [
      `Doctor: ${doctor.name}`,
      `Specialty: ${doctor.specialty || 'General Practitioner'}`,
      doctor.hospital ? `Hospital / Clinic: ${doctor.hospital}` : '',
      doctor.phone ? `Phone: ${doctor.phone}` : '',
      doctor.email ? `Email: ${doctor.email}` : '',
      notes ? `Appointment Notes: ${notes}` : '',
      `Scheduled via MediBox Healthcare Companion.`,
    ]
      .filter(Boolean)
      .join('\n'),
    location: doctor.hospital || doctor.address || 'Clinic / Hospital',
    start: {
      dateTime: startDateTime.toISOString(),
    },
    end: {
      dateTime: endDateTime.toISOString(),
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup' as const, minutes: 1440 }, // 1 day before
        { method: 'popup' as const, minutes: 120 }, // 2 hours before
      ],
    },
    extendedProperties: {
      private: {
        source: 'medibox-doctor',
        doctorName: doctor.name,
      },
    },
  };

  return createGoogleCalendarEvent(calendarId, eventPayload);
}

/**
 * Sync prescription refill alert to Google Calendar
 */
export async function syncRefillReminderToCalendar(
  medicine: Medicine,
  calendarId: string = 'primary'
): Promise<GoogleCalendarEvent> {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  const endDateTime = new Date(tomorrow.getTime() + 30 * 60000);

  const eventPayload = {
    summary: `⚠️ Pharmacy Refill Alert: ${medicine.name} (${medicine.current_stock} left)`,
    description: [
      `Urgent Refill Warning:`,
      `Medicine: ${medicine.name} (${medicine.strength})`,
      `Stock Remaining: ${medicine.current_stock} ${medicine.unit}`,
      `Daily Usage: ${medicine.daily_usage} ${medicine.unit}/day`,
      `Please refill at pharmacy or contact your prescribing physician.`,
    ].join('\n'),
    start: {
      dateTime: tomorrow.toISOString(),
    },
    end: {
      dateTime: endDateTime.toISOString(),
    },
    reminders: {
      useDefault: false,
      overrides: [{ method: 'popup' as const, minutes: 60 }],
    },
    extendedProperties: {
      private: {
        source: 'medibox-refill',
        medicineId: medicine.id,
      },
    },
  };

  return createGoogleCalendarEvent(calendarId, eventPayload);
}
