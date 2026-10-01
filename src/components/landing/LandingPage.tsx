import React from 'react';
import {
  Cpu,
  Wifi,
  Database,
  ArrowRight,
  Sparkles,
  Boxes,
  Sliders,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  onExploreDemo: () => void;
  onOpenSimulator: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onSignIn,
  onExploreDemo,
  onOpenSimulator,
}) => {
  const { signInAsDemo } = useMediBox();

  const handleDemoClick = () => {
    signInAsDemo();
    onExploreDemo();
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500/20">
      {/* Top Banner: University Medical Device Hackathon 2026 */}
      <div className="w-full bg-slate-900/60 border-b border-slate-800/80 px-4 py-2 text-center text-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 flex-wrap text-slate-300">
          <span className="font-semibold text-cyan-400">University Medical Device Hackathon 2026</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>ESP32 Smart Dispenser & Medication Management Website</span>
          <button
            onClick={onOpenSimulator}
            className="ml-2 font-medium text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 hover:underline"
          >
            Launch Event Simulator <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24 max-w-6xl mx-auto w-full">
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Medi<span className="text-cyan-400">Box</span>
          </h1>

          <p className="text-xl sm:text-2xl font-semibold text-slate-200 tracking-normal">
            Smarter Medication. Better Adherence.
          </p>

          <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            An intelligent medication management platform that connects medicines, reminders, inventory, supplements, adherence tracking, and a smart dispensing device in one place.
          </p>

          {/* Action Buttons */}
          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={onGetStarted}
              className="touch-target w-full sm:w-auto px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onSignIn}
              className="touch-target w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs border border-slate-800 transition-colors"
            >
              Sign In
            </button>

            <button
              onClick={handleDemoClick}
              className="touch-target w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Explore Demo</span>
            </button>
          </div>
        </div>

        {/* Section 3: Architecture Diagram (Clean, elegant) */}
        <div className="mt-14 max-w-3xl mx-auto">
          <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  System Architecture & Communication Flow
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                REST API Protocol
              </span>
            </div>

            {/* Architecture Node Visualizer */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-center text-center">
              {/* Node 1: MediBox Device */}
              <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1.5">
                <div className="w-8 h-8 mx-auto rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-white">MediBox Device</div>
                <p className="text-[10px] text-slate-400 leading-tight">6 Servo Compartments & IR Sensors</p>
              </div>

              {/* Connector */}
              <div className="flex flex-col items-center justify-center text-cyan-400">
                <span className="text-sm font-mono font-bold">↕</span>
                <span className="text-[10px] text-slate-500">GPIO / I2C</span>
              </div>

              {/* Node 2: ESP32 */}
              <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1.5">
                <div className="w-8 h-8 mx-auto rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-300">
                  <Wifi className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-white">ESP32 Controller</div>
                <p className="text-[10px] text-slate-400 leading-tight">FreeRTOS · Wi-Fi & BLE Stack</p>
              </div>

              {/* Connector */}
              <div className="flex flex-col items-center justify-center text-cyan-400">
                <span className="text-sm font-mono font-bold">↕</span>
                <span className="text-[10px] text-slate-400 font-medium">Wi-Fi / BLE</span>
              </div>

              {/* Node 3: Website & Database */}
              <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1.5">
                <div className="w-8 h-8 mx-auto rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Database className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-white">Website & API</div>
                <p className="text-[10px] text-slate-400 leading-tight">Adherence, Stock Audit & Reminders</p>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
          <div className="p-5 bg-slate-900/30 border border-slate-800/80 rounded-2xl space-y-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">Smart ESP32 Dispenser</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Motorized servo compartments with IR drop verification ensure accurate physical release on scheduled clock intervals.
            </p>
          </div>

          <div className="p-5 bg-slate-900/30 border border-slate-800/80 rounded-2xl space-y-2">
            <Boxes className="w-5 h-5 text-teal-400" />
            <h3 className="text-sm font-semibold text-white">Automated Inventory</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Calculates remaining supply days based on daily usage and alerts when prescriptions reach low-stock thresholds.
            </p>
          </div>

          <div className="p-5 bg-slate-900/30 border border-slate-800/80 rounded-2xl space-y-2">
            <Sliders className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Universal Accessibility</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Engineered for blind, hard-of-hearing, and motor-impaired patients with Text-to-Speech, vibration haptics, and large touch targets.
            </p>
          </div>
        </div>
      </section>

      {/* Medical Safety Disclaimer Footer */}
      <footer className="w-full bg-[#05080f] border-t border-slate-800/60 py-5 px-4 text-center">
        <div className="max-w-4xl mx-auto space-y-1.5">
          <p className="text-xs text-slate-400">
            <strong className="text-slate-300">Medical Safety Notice:</strong> MediBox is a medication organization, reminder, and tracking prototype. It does not replace professional medical advice.
          </p>
          <div className="text-[11px] text-slate-400">
            © 2026 MediBox Healthcare IoT · Medical Device Hackathon Edition · ESP32 Firmware v2.4.1
          </div>
        </div>
      </footer>
    </div>
  );
};
