import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MapPin,
  Pill,
  Stethoscope,
  X,
  AlertCircle,
  ShieldCheck,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import {
  listGoogleCalendars,
  listGoogleCalendarEvents,
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  syncMedicineScheduleToCalendar,
  syncDoctorAppointmentToCalendar,
  syncRefillReminderToCalendar,
  GoogleCalendarItem,
  GoogleCalendarEvent,
} from '../../services/googleCalendar';
import {
  getGoogleAccessToken,
  authorizeGoogleWorkspace,
} from '../../services/firebase';

export const GoogleCalendarView: React.FC = () => {
  const { medicines, doctor, currentUser } = useMediBox();

  const [calendars, setCalendars] = useState<GoogleCalendarItem[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('primary');
  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isAuthorizing, setIsAuthorizing] = useState<boolean>(false);
  const [hasAuth, setHasAuth] = useState<boolean>(Boolean(getGoogleAccessToken()));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Time filter: 'today' | 'week' | 'month'
  const [timeFilter, setTimeFilter] = useState<'today' | 'week' | 'month'>('week');

  // Add Event Modal
  const [isAddEventModalOpen, setIsAddEventModalOpen] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [newEventTime, setNewEventTime] = useState('09:00');
  const [newEventDuration, setNewEventDuration] = useState('30');
  const [newEventLocation, setNewEventLocation] = useState('');
  const [newEventDescription, setNewEventDescription] = useState('');

  // Explicit User Confirmation Dialog for Destructive Operations (MANDATORY per Workspace Integration skill)
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState<GoogleCalendarEvent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Syncing loaders
  const [isSyncingMeds, setIsSyncingMeds] = useState(false);
  const [isSyncingDoctor, setIsSyncingDoctor] = useState(false);
  const [isSyncingRefills, setIsSyncingRefills] = useState(false);

  // Load events
  const loadEvents = useCallback(async (calId: string = selectedCalendarId, filter = timeFilter) => {
    if (!getGoogleAccessToken()) {
      setHasAuth(false);
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      const timeMin = startOfToday.toISOString();

      let timeMaxDate = new Date(startOfToday);
      if (filter === 'today') {
        timeMaxDate.setHours(23, 59, 59, 999);
      } else if (filter === 'week') {
        timeMaxDate.setDate(timeMaxDate.getDate() + 7);
      } else {
        timeMaxDate.setDate(timeMaxDate.getDate() + 30);
      }

      const fetchedEvents = await listGoogleCalendarEvents(calId, {
        timeMin,
        timeMax: timeMaxDate.toISOString(),
        maxResults: 100,
      });

      setEvents(fetchedEvents);
      setHasAuth(true);
    } catch (err: any) {
      if (err.message === 'NOT_AUTHENTICATED' || err.message === 'TOKEN_EXPIRED') {
        setHasAuth(false);
        setErrorMsg('Google Workspace authorization required to access Calendar.');
      } else {
        setErrorMsg(err.message || 'Failed to load Google Calendar events.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedCalendarId, timeFilter]);

  // Load calendars on mount or auth
  const loadCalendars = useCallback(async () => {
    if (!getGoogleAccessToken()) {
      setHasAuth(false);
      return;
    }

    try {
      const list = await listGoogleCalendars();
      setCalendars(list);
      setHasAuth(true);
      const primary = list.find((c) => c.primary) || list[0];
      if (primary) {
        setSelectedCalendarId(primary.id);
      }
    } catch (err: any) {
      if (err.message === 'NOT_AUTHENTICATED' || err.message === 'TOKEN_EXPIRED') {
        setHasAuth(false);
      }
    }
  }, []);

  useEffect(() => {
    if (getGoogleAccessToken()) {
      setHasAuth(true);
      loadCalendars();
      loadEvents(selectedCalendarId, timeFilter);
    }
  }, [loadCalendars, loadEvents, selectedCalendarId, timeFilter]);

  const handleAuthorize = async () => {
    setIsAuthorizing(true);
    setErrorMsg(null);
    try {
      const token = await authorizeGoogleWorkspace();
      if (token) {
        setHasAuth(true);
        setSuccessMsg('Google Calendar connected successfully!');
        await loadCalendars();
        await loadEvents(selectedCalendarId, timeFilter);
      } else {
        setErrorMsg('Authorization was cancelled or popup closed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to connect Google Calendar.');
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleSyncAllMedicines = async () => {
    if (medicines.length === 0) {
      setErrorMsg('No active medicines to sync. Please add prescriptions first.');
      return;
    }

    setIsSyncingMeds(true);
    setErrorMsg(null);
    try {
      let createdCount = 0;
      for (const med of medicines) {
        const results = await syncMedicineScheduleToCalendar(med, undefined, selectedCalendarId);
        createdCount += results.length;
      }
      setSuccessMsg(`Successfully synced ${createdCount} medication reminder events to Google Calendar!`);
      await loadEvents(selectedCalendarId, timeFilter);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error syncing medications to Calendar.');
    } finally {
      setIsSyncingMeds(false);
    }
  };

  const handleSyncDoctorAppointment = async () => {
    if (!doctor || !doctor.name) {
      setErrorMsg('No doctor information found. Please configure doctor details in settings.');
      return;
    }

    setIsSyncingDoctor(true);
    setErrorMsg(null);
    try {
      // Create appointment reminder for tomorrow 10:00 AM as a starter
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      await syncDoctorAppointmentToCalendar(
        doctor,
        tomorrow.toISOString(),
        'Routine prescription checkup and blood pressure review',
        selectedCalendarId
      );

      setSuccessMsg(`Added appointment with ${doctor.name} to Google Calendar!`);
      await loadEvents(selectedCalendarId, timeFilter);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error syncing doctor appointment.');
    } finally {
      setIsSyncingDoctor(false);
    }
  };

  const handleSyncRefillAlerts = async () => {
    const lowStockMeds = medicines.filter((m) => m.current_stock <= m.low_stock_threshold);
    if (lowStockMeds.length === 0) {
      setSuccessMsg('All medications are currently well-stocked. No low-stock alerts needed!');
      return;
    }

    setIsSyncingRefills(true);
    setErrorMsg(null);
    try {
      for (const med of lowStockMeds) {
        await syncRefillReminderToCalendar(med, selectedCalendarId);
      }
      setSuccessMsg(`Synced ${lowStockMeds.length} prescription refill reminders to Google Calendar!`);
      await loadEvents(selectedCalendarId, timeFilter);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error syncing refill reminders.');
    } finally {
      setIsSyncingRefills(false);
    }
  };

  const handleCreateCustomEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle) return;

    setIsLoading(true);
    setErrorMsg(null);
    try {
      const startDateTime = new Date(`${newEventDate}T${newEventTime}:00`);
      const durationMin = parseInt(newEventDuration, 10) || 30;
      const endDateTime = new Date(startDateTime.getTime() + durationMin * 60000);

      await createGoogleCalendarEvent(selectedCalendarId, {
        summary: newEventTitle,
        description: newEventDescription ? `${newEventDescription}\n\nManaged via MediBox Healthcare` : 'Managed via MediBox Healthcare',
        location: newEventLocation,
        start: { dateTime: startDateTime.toISOString() },
        end: { dateTime: endDateTime.toISOString() },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 15 },
            { method: 'popup', minutes: 60 },
          ],
        },
        extendedProperties: {
          private: { source: 'medibox-custom' },
        },
      });

      setIsAddEventModalOpen(false);
      setNewEventTitle('');
      setNewEventLocation('');
      setNewEventDescription('');
      setSuccessMsg('Event added to Google Calendar!');
      await loadEvents(selectedCalendarId, timeFilter);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create calendar event.');
    } finally {
      setIsLoading(false);
    }
  };

  // Execute Destructive Delete (AFTER user explicit confirmation)
  const handleConfirmDeleteEvent = async () => {
    if (!confirmDeleteEvent) return;
    setIsDeleting(true);
    setErrorMsg(null);

    try {
      await deleteGoogleCalendarEvent(selectedCalendarId, confirmDeleteEvent.id);
      setSuccessMsg(`Deleted event "${confirmDeleteEvent.summary}" from Google Calendar.`);
      setConfirmDeleteEvent(null);
      await loadEvents(selectedCalendarId, timeFilter);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete event from Google Calendar.');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatEventTime = (event: GoogleCalendarEvent) => {
    if (event.start?.dateTime) {
      const d = new Date(event.start.dateTime);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return 'All Day';
  };

  const formatEventDate = (event: GoogleCalendarEvent) => {
    const rawDate = event.start?.dateTime || event.start?.date;
    if (!rawDate) return '';
    const d = new Date(rawDate);
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0b1329] via-[#0d1836] to-[#0a1122] border border-cyan-500/20 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase font-bold tracking-wider text-cyan-400 bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                Google Workspace Verified
              </span>
              {hasAuth ? (
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Connected
                </span>
              ) : (
                <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Auth Required
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 flex items-center justify-center">
                <CalendarIcon className="w-5 h-5 text-cyan-400" />
              </div>
              Google Calendar Medical Sync
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Synchronize medication dosing times, dispenser compartment alerts, and doctor consultations directly to your personal Google Calendar.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!hasAuth ? (
              <button
                onClick={handleAuthorize}
                disabled={isAuthorizing}
                className="touch-target px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isAuthorizing ? 'animate-spin' : ''}`} />
                <span>{isAuthorizing ? 'Connecting to Google...' : 'Connect Google Calendar'}</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => setIsAddEventModalOpen(true)}
                  className="touch-target px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Event</span>
                </button>
                <a
                  href="https://calendar.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-target px-3.5 py-2 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <span>Open Google Calendar</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-300 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-300 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-400 hover:text-rose-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Sync Toolbar */}
      {hasAuth && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Sync Medications */}
          <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold mb-1">
                <Pill className="w-4 h-4" />
                <span>Medication Schedule</span>
              </div>
              <p className="text-xs text-slate-400">
                Sync all {medicines.length} prescriptions and daily dosing times to Google Calendar with 10-min alerts.
              </p>
            </div>
            <button
              onClick={handleSyncAllMedicines}
              disabled={isSyncingMeds}
              className="touch-target w-full py-2 px-3 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingMeds ? 'animate-spin' : ''}`} />
              <span>{isSyncingMeds ? 'Syncing...' : 'Sync Prescriptions'}</span>
            </button>
          </div>

          {/* Sync Doctor Appointment */}
          <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-purple-400 text-xs font-bold mb-1">
                <Stethoscope className="w-4 h-4" />
                <span>Doctor Consultation</span>
              </div>
              <p className="text-xs text-slate-400">
                Schedule a checkup with {doctor?.name || 'Primary Physician'} with clinic details and alarms.
              </p>
            </div>
            <button
              onClick={handleSyncDoctorAppointment}
              disabled={isSyncingDoctor}
              className="touch-target w-full py-2 px-3 bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isSyncingDoctor ? 'Adding...' : 'Add Doctor Visit'}</span>
            </button>
          </div>

          {/* Sync Refill Alerts */}
          <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-1">
                <AlertTriangle className="w-4 h-4" />
                <span>Pharmacy Refill Reminders</span>
              </div>
              <p className="text-xs text-slate-400">
                Automatically add calendar reminder tasks for any medicines with low stock.
              </p>
            </div>
            <button
              onClick={handleSyncRefillAlerts}
              disabled={isSyncingRefills}
              className="touch-target w-full py-2 px-3 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingRefills ? 'animate-spin' : ''}`} />
              <span>{isSyncingRefills ? 'Checking...' : 'Sync Refill Alerts'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Calendar Controls & Events Table */}
      <div className="bg-[#0a0f1d] border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Google Calendar Feed</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                {events.length}
              </span>
            </h2>

            {/* Calendar Selector */}
            {calendars.length > 1 && (
              <select
                value={selectedCalendarId}
                onChange={(e) => {
                  setSelectedCalendarId(e.target.value);
                  loadEvents(e.target.value, timeFilter);
                }}
                className="text-xs bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200"
              >
                {calendars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.summary} {c.primary ? '(Primary)' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Range filters */}
            <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-1 text-xs">
              <button
                onClick={() => {
                  setTimeFilter('today');
                  loadEvents(selectedCalendarId, 'today');
                }}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  timeFilter === 'today' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => {
                  setTimeFilter('week');
                  loadEvents(selectedCalendarId, 'week');
                }}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  timeFilter === 'week' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => {
                  setTimeFilter('month');
                  loadEvents(selectedCalendarId, 'month');
                }}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  timeFilter === 'month' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                30 Days
              </button>
            </div>

            <button
              onClick={() => loadEvents(selectedCalendarId, timeFilter)}
              disabled={isLoading || !hasAuth}
              className="touch-target p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition-colors"
              title="Refresh calendar events"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Content View */}
        {!hasAuth ? (
          <div className="p-8 sm:p-12 text-center space-y-4 bg-slate-900/30 border border-slate-800/80 rounded-2xl">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Google Calendar Connection</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Authorize MediBox with Google Workspace to synchronize your medication reminders and clinic visits to your Google Calendar.
              </p>
            </div>
            <button
              onClick={handleAuthorize}
              disabled={isAuthorizing}
              className="touch-target inline-flex items-center gap-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-cyan-500/20 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isAuthorizing ? 'animate-spin' : ''}`} />
              <span>Connect Google Calendar</span>
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
            <span>Fetching events from Google Calendar...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center space-y-3 bg-slate-900/30 border border-slate-800/80 rounded-2xl">
            <p className="text-sm font-semibold text-white">No upcoming events found</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No calendar events found for this time range. Click &apos;Sync Prescriptions&apos; above to populate your calendar.
            </p>
            <button
              onClick={handleSyncAllMedicines}
              className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-colors"
            >
              Sync Prescriptions Now
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {events.map((event) => {
              const isMediBoxEvent =
                event.summary.toLowerCase().includes('medibox') ||
                event.extendedProperties?.private?.source?.startsWith('medibox');

              return (
                <div
                  key={event.id}
                  className="p-4 bg-[#0d1322] border border-slate-800/80 hover:border-slate-700/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-white tracking-tight truncate">
                        {event.summary}
                      </span>
                      {isMediBoxEvent && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold">
                          MediBox Health
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1 font-mono text-slate-300">
                        <CalendarIcon className="w-3.5 h-3.5 text-cyan-400" />
                        {formatEventDate(event)}
                      </span>
                      <span className="flex items-center gap-1 font-mono text-slate-300">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        {formatEventTime(event)}
                      </span>
                      {event.location && (
                        <span className="flex items-center gap-1 text-slate-400 truncate max-w-xs">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          {event.location}
                        </span>
                      )}
                    </div>

                    {event.description && (
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1 whitespace-pre-line bg-slate-950/40 p-2 rounded-lg border border-slate-800/50">
                        {event.description}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {event.htmlLink && (
                      <a
                        href={event.htmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="touch-target p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition-colors"
                        title="View in Google Calendar"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => setConfirmDeleteEvent(event)}
                      className="touch-target p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-slate-800 rounded-xl transition-colors"
                      title="Delete event from Google Calendar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* --- ADD CUSTOM EVENT MODAL --- */}
      {isAddEventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-6 relative text-slate-100 space-y-4">
            <button
              onClick={() => setIsAddEventModalOpen(false)}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-base font-bold text-white">Create Google Calendar Event</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Add an appointment or medication schedule to your primary Google Calendar.
              </p>
            </div>

            <form onSubmit={handleCreateCustomEvent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Event Title *</label>
                <input
                  type="text"
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  placeholder="e.g. Cardiologist consultation at Metro Hospital"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Date *</label>
                  <input
                    type="date"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Start Time *</label>
                  <input
                    type="time"
                    value={newEventTime}
                    onChange={(e) => setNewEventTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Duration (mins)</label>
                  <select
                    value={newEventDuration}
                    onChange={(e) => setNewEventDuration(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">1 hour</option>
                    <option value="90">1.5 hours</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Location</label>
                  <input
                    type="text"
                    value={newEventLocation}
                    onChange={(e) => setNewEventLocation(e.target.value)}
                    placeholder="e.g. 100 Medical Plaza"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Notes / Instructions</label>
                <textarea
                  value={newEventDescription}
                  onChange={(e) => setNewEventDescription(e.target.value)}
                  placeholder="Additional health or prescription notes..."
                  rows={2}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddEventModalOpen(false)}
                  className="touch-target px-4 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="touch-target px-5 py-2 text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl shadow-sm"
                >
                  Create Calendar Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EXPLICIT USER CONFIRMATION MODAL FOR DESTRUCTIVE WORKSPACE API OPERATIONS (MANDATORY) --- */}
      {confirmDeleteEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-rose-500/30 rounded-2xl shadow-2xl p-6 text-slate-100 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Delete Google Calendar Event?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to permanently delete event{' '}
                <strong className="text-white">&ldquo;{confirmDeleteEvent.summary}&rdquo;</strong> from your Google Calendar?
              </p>
              <p className="text-[11px] text-slate-400 font-mono mt-1">
                Scheduled: {formatEventDate(confirmDeleteEvent)} at {formatEventTime(confirmDeleteEvent)}
              </p>
            </div>

            <div className="p-3 bg-rose-950/30 border border-rose-900/50 rounded-xl text-[11px] text-rose-200">
              This action will remove the event directly from your Google Calendar account.
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmDeleteEvent(null)}
                disabled={isDeleting}
                className="touch-target px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteEvent}
                disabled={isDeleting}
                className="touch-target px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-sm flex items-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Confirm Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
