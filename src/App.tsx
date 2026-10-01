import React, { useState, useEffect, useCallback } from 'react';
import { useMediBox } from './hooks/useMediBox';
import { store } from './services/store';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { LandingPage } from './components/landing/LandingPage';
import { DashboardView } from './components/dashboard/DashboardView';
import { MedicinesView } from './components/medicines/MedicinesView';
import { InventoryView } from './components/inventory/InventoryView';
import { SupplementsView } from './components/supplements/SupplementsView';
import { ScheduleView } from './components/schedule/ScheduleView';
import { HistoryView } from './components/history/HistoryView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { DeviceView } from './components/device/DeviceView';
import { CaregiverView } from './components/caregiver/CaregiverView';
import { AccessibilityView } from './components/accessibility/AccessibilityView';
import { SettingsView } from './components/settings/SettingsView';
import { GoogleCalendarView } from './components/calendar/GoogleCalendarView';
import { GoogleTasksView } from './components/tasks/GoogleTasksView';
import { NetworkStatusBanner } from './components/layout/NetworkStatusBanner';
import { AuthModal } from './components/auth/AuthModal';
import { PublicAuthPage } from './components/auth/PublicAuthPage';
import { DemoSimulatorModal } from './components/simulator/DemoSimulatorModal';
import { DoctorModal } from './components/doctor/DoctorModal';
import { EmergencyModal } from './components/emergency/EmergencyModal';

// Protected routes catalog (Section 3)
const PROTECTED_ROUTES = [
  '/dashboard',
  '/medicines',
  '/inventory',
  '/supplements',
  '/schedule',
  '/calendar',
  '/tasks',
  '/history',
  '/reports',
  '/medibox',
  '/caregiver',
  '/profile',
  '/doctor',
  '/emergency',
  '/settings',
  '/accessibility',
  '/notifications',
];

const PUBLIC_ROUTES = ['/', '/login', '/signup', '/forgot-password', '/reset-password'];

export default function App() {
  const { currentUser } = useMediBox();

  // Current view representation
  const [currentView, setCurrentView] = useState<string>('landing');
  const [redirectTarget, setRedirectTarget] = useState<string | null>(() => {
    return sessionStorage.getItem('medibox_auth_redirect');
  });

  // Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  /**
   * Helper to parse and classify route path
   */
  const parseCurrentPath = useCallback(() => {
    const rawPath = window.location.pathname || '/';
    // If hash routing is used as fallback (e.g. #/medicines)
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      return window.location.hash.substring(1);
    }
    return rawPath === '' ? '/' : rawPath;
  }, []);

  /**
   * Route dispatcher enforcing Section 3 authentication rules
   */
  const handleRouteSync = useCallback(() => {
    const path = parseCurrentPath();

    // Check if path is public
    if (PUBLIC_ROUTES.includes(path)) {
      if (store.currentUser && path !== '/') {
        // Authenticated user trying to access public auth routes -> redirect to dashboard
        window.history.replaceState(null, '', '/dashboard');
        setCurrentView('dashboard');
        return;
      }

      if (path === '/') {
        if (store.currentUser) {
          setCurrentView('dashboard');
        } else {
          setCurrentView('landing');
        }
      } else if (path === '/login') {
        setCurrentView('login');
      } else if (path === '/signup') {
        setCurrentView('signup');
      } else if (path === '/forgot-password') {
        setCurrentView('forgot-password');
      } else if (path === '/reset-password') {
        setCurrentView('reset-password');
      }
      return;
    }

    // Check if path matches a protected route (including wildcard /medicines/*)
    const isProtected =
      PROTECTED_ROUTES.some((pr) => path === pr || path.startsWith(pr + '/')) ||
      path.startsWith('/medicines/');

    if (isProtected) {
      if (!store.currentUser) {
        // Section 3: Protected page -> Auth check -> Not authenticated -> Redirect to /login
        sessionStorage.setItem('medibox_auth_redirect', path);
        setRedirectTarget(path);
        window.history.replaceState(null, '', '/login');
        setCurrentView('login');
        return;
      }

      // User is authenticated, route to appropriate view
      if (path === '/dashboard') setCurrentView('dashboard');
      else if (path.startsWith('/medicines')) setCurrentView('medicines');
      else if (path.startsWith('/inventory')) setCurrentView('inventory');
      else if (path.startsWith('/supplements')) setCurrentView('supplements');
      else if (path.startsWith('/schedule')) setCurrentView('schedule');
      else if (path.startsWith('/calendar')) setCurrentView('calendar');
      else if (path.startsWith('/tasks')) setCurrentView('tasks');
      else if (path.startsWith('/history')) setCurrentView('history');
      else if (path.startsWith('/reports')) setCurrentView('analytics');
      else if (path.startsWith('/medibox')) setCurrentView('device');
      else if (path.startsWith('/caregiver')) setCurrentView('caregiver');
      else if (path.startsWith('/profile') || path.startsWith('/settings')) setCurrentView('settings');
      else if (path.startsWith('/accessibility')) setCurrentView('accessibility');
      else if (path.startsWith('/doctor')) {
        setCurrentView('dashboard');
        setIsDoctorModalOpen(true);
      } else if (path.startsWith('/emergency')) {
        setCurrentView('dashboard');
        setIsEmergencyModalOpen(true);
      } else if (path.startsWith('/notifications')) {
        setCurrentView('dashboard');
      } else {
        setCurrentView('dashboard');
      }
      return;
    }

    // Fallback: if unknown route and logged in -> dashboard; if guest -> landing
    if (store.currentUser) {
      setCurrentView('dashboard');
    } else {
      setCurrentView('landing');
    }
  }, [parseCurrentPath]);

  // Sync on mount and browser back/forward navigation
  useEffect(() => {
    handleRouteSync();
    const handlePopState = () => handleRouteSync();
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [handleRouteSync]);

  // Trigger route sync when currentUser updates
  useEffect(() => {
    handleRouteSync();
  }, [currentUser, handleRouteSync]);

  // Navigate function with History API updates
  const navigateTo = (viewOrRoute: string) => {
    let route = viewOrRoute;
    if (!route.startsWith('/')) {
      if (route === 'landing') route = '/';
      else if (route === 'analytics') route = '/reports';
      else if (route === 'device') route = '/medibox';
      else route = `/${viewOrRoute}`;
    }

    // Check protected access before navigating
    const isProtected =
      PROTECTED_ROUTES.some((pr) => route === pr || route.startsWith(pr + '/')) ||
      route.startsWith('/medicines/');

    if (isProtected && !store.currentUser) {
      sessionStorage.setItem('medibox_auth_redirect', route);
      setRedirectTarget(route);
      window.history.pushState(null, '', '/login');
      setCurrentView('login');
      return;
    }

    window.history.pushState(null, '', route);
    handleRouteSync();
  };

  const handleAuthSuccess = (targetRoute?: string) => {
    const destination = targetRoute || redirectTarget || '/dashboard';
    sessionStorage.removeItem('medibox_auth_redirect');
    setRedirectTarget(null);
    setIsAuthModalOpen(false);
    navigateTo(destination);
  };

  const openAuth = (mode: 'signin' | 'signup' | 'forgot' = 'signin') => {
    if (mode === 'signup') navigateTo('/signup');
    else if (mode === 'forgot') navigateTo('/forgot-password');
    else navigateTo('/login');
  };

  // Global keyboard shortcuts for accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAuthModalOpen(false);
        setIsSimulatorOpen(false);
        setIsDoctorModalOpen(false);
        setIsEmergencyModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isPublicAuthView = ['login', 'signup', 'forgot-password', 'reset-password'].includes(currentView);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/20">
      {/* Network and Firestore Offline Status Banner */}
      <NetworkStatusBanner />

      {/* Top Navbar */}
      <Navbar
        onOpenAuth={() => openAuth('signin')}
        onOpenSimulator={() => setIsSimulatorOpen(true)}
        onNavigate={(view) => navigateTo(view)}
        currentView={currentView}
      />

      {/* Main View Area */}
      {isPublicAuthView ? (
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
          <PublicAuthPage
            initialMode={currentView as any}
            redirectTarget={redirectTarget}
            onSuccess={handleAuthSuccess}
            onNavigate={(route) => navigateTo(route)}
          />
        </main>
      ) : currentView === 'landing' ? (
        <LandingPage
          onGetStarted={() => navigateTo('/signup')}
          onSignIn={() => navigateTo('/login')}
          onExploreDemo={() => navigateTo('/dashboard')}
          onOpenSimulator={() => setIsSimulatorOpen(true)}
        />
      ) : (
        <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
          {/* Desktop Left Sidebar */}
          <Sidebar
            currentView={currentView}
            onNavigate={(view) => navigateTo(view)}
            onOpenSimulator={() => setIsSimulatorOpen(true)}
          />

          {/* Main Content Area */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl w-full">
            {currentView === 'dashboard' && (
              <DashboardView
                onNavigate={(v) => navigateTo(v)}
                onOpenAddMedicine={() => navigateTo('/medicines')}
                onOpenSimulator={() => setIsSimulatorOpen(true)}
                onEditDoctor={() => setIsDoctorModalOpen(true)}
                onEditEmergency={() => setIsEmergencyModalOpen(true)}
              />
            )}

            {currentView === 'medicines' && <MedicinesView />}
            {currentView === 'inventory' && <InventoryView />}
            {currentView === 'supplements' && <SupplementsView />}
            {currentView === 'schedule' && <ScheduleView />}
            {currentView === 'calendar' && <GoogleCalendarView />}
            {currentView === 'tasks' && <GoogleTasksView />}
            {currentView === 'history' && <HistoryView />}
            {currentView === 'analytics' && <AnalyticsView />}
            {currentView === 'device' && <DeviceView onOpenSimulator={() => setIsSimulatorOpen(true)} />}
            {currentView === 'caregiver' && <CaregiverView />}
            {currentView === 'accessibility' && <AccessibilityView />}
            {currentView === 'settings' && (
              <SettingsView
                onEditDoctor={() => setIsDoctorModalOpen(true)}
                onEditEmergency={() => setIsEmergencyModalOpen(true)}
              />
            )}

            {/* Medical Safety Disclaimer in App View Footer (Section 47) */}
            <div className="mt-12 pt-6 border-t border-slate-800/80 text-center text-xs text-slate-500">
              <p>
                <strong className="text-slate-400">Medical Safety Notice:</strong> MediBox is a medication organization, reminder, and tracking prototype. It does not replace professional medical advice.
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                Medical Device Hackathon 2026 Prototype · ESP32 Firmware v2.4.1
              </p>
            </div>
          </main>
        </div>
      )}

      {/* Mobile Bottom Navigation (Section 38) */}
      {!isPublicAuthView && currentView !== 'landing' && (
        <MobileNav
          currentView={currentView}
          onNavigate={(v) => navigateTo(v)}
          onOpenSimulator={() => setIsSimulatorOpen(true)}
        />
      )}

      {/* Modals */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authMode}
        onSuccess={() => handleAuthSuccess()}
      />

      <DemoSimulatorModal
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
      />

      <DoctorModal
        isOpen={isDoctorModalOpen}
        onClose={() => setIsDoctorModalOpen(false)}
      />

      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
      />
    </div>
  );
}
