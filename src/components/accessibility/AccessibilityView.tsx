import React, { useState } from 'react';
import {
  Eye,
  Ear,
  Sliders,
  Sparkles,
  Volume2,
  Radio,
  Zap,
  Check,
  RotateCcw,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { speakText, triggerHaptic, playChime } from '../../utils/accessibility';

export const AccessibilityView: React.FC = () => {
  const { currentUser, updateAccessibility, setAccessibilityPreset } = useMediBox();
  const acc = currentUser?.accessibility || {
    preset: 'standard',
    largeText: false,
    highContrast: false,
    readAloud: false,
    vibrationAlerts: true,
    reduceMotion: false,
    keyboardNavHighlights: true,
    speechRate: 1.0,
  };

  const [speechTestMsg, setSpeechTestMsg] = useState<string | null>(null);
  const [vibrationTestMsg, setVibrationTestMsg] = useState<string | null>(null);

  const handleTestSpeech = () => {
    const text = 'This is MediBox Text-to-Speech accessibility. Your next medication is Paracetamol, 500 milligrams. Take one tablet with water.';
    speakText(text, acc.speechRate);
    setSpeechTestMsg('Audio output active: SpeechSynthesis stream running');
    setTimeout(() => setSpeechTestMsg(null), 4000);
  };

  const handleTestVibration = () => {
    triggerHaptic([200, 100, 200, 100, 400]);
    playChime('reminder');
    setVibrationTestMsg('Haptic vibration pulsed [200ms, 100ms, 200ms]');
    setTimeout(() => setVibrationTestMsg(null), 3500);
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Accessibility Settings</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Custom interfaces and assistive features for blind, deaf, hard-of-hearing, and motor-impaired users.
        </p>
      </div>

      {/* SECTION 27: Presets Selection Grid */}
      <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-bold text-white tracking-wide">ACCESSIBILITY PRESETS</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Preset 1: Standard */}
          <button
            type="button"
            onClick={() => setAccessibilityPreset('standard')}
            className={`p-4 rounded-xl border text-left transition-all min-h-[56px] ${
              acc.preset === 'standard'
                ? 'bg-cyan-500/15 border-cyan-500/50 text-white shadow-md'
                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-xs">Standard</span>
              {acc.preset === 'standard' && <Check className="w-4 h-4 text-cyan-400" />}
            </div>
            <p className="text-[11px] text-slate-400">Normal balanced interface with full telemetry.</p>
          </button>

          {/* Preset 2: Vision Assistance */}
          <button
            type="button"
            onClick={() => setAccessibilityPreset('vision')}
            className={`p-4 rounded-xl border text-left transition-all min-h-[56px] ${
              acc.preset === 'vision'
                ? 'bg-cyan-500/15 border-cyan-500/50 text-white shadow-md'
                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-xs flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-cyan-400" />
                Vision Assistance
              </span>
              {acc.preset === 'vision' && <Check className="w-4 h-4 text-cyan-400" />}
            </div>
            <p className="text-[11px] text-slate-400">High contrast, large fonts, auto Text-to-Speech.</p>
          </button>

          {/* Preset 3: Hearing Assistance */}
          <button
            type="button"
            onClick={() => setAccessibilityPreset('hearing')}
            className={`p-4 rounded-xl border text-left transition-all min-h-[56px] ${
              acc.preset === 'hearing'
                ? 'bg-cyan-500/15 border-cyan-500/50 text-white shadow-md'
                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-xs flex items-center gap-1.5">
                <Ear className="w-3.5 h-3.5 text-teal-400" />
                Hearing Assistance
              </span>
              {acc.preset === 'hearing' && <Check className="w-4 h-4 text-teal-400" />}
            </div>
            <p className="text-[11px] text-slate-400">Visual flash alerts, haptics, descriptive text badges.</p>
          </button>

          {/* Preset 4: Motor Assistance */}
          <button
            type="button"
            onClick={() => setAccessibilityPreset('motor')}
            className={`p-4 rounded-xl border text-left transition-all min-h-[56px] ${
              acc.preset === 'motor'
                ? 'bg-cyan-500/15 border-cyan-500/50 text-white shadow-md'
                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-xs flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-blue-400" />
                Motor Assistance
              </span>
              {acc.preset === 'motor' && <Check className="w-4 h-4 text-blue-400" />}
            </div>
            <p className="text-[11px] text-slate-400">Generous 56px touch targets, zero complex animations.</p>
          </button>
        </div>
      </div>

      {/* SECTION 31 & 42: Individual Toggle Controls with aligned toggles & test buttons */}
      <div className="bg-[#0b1222] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <h3 className="text-sm font-bold text-white tracking-wide">CUSTOM ACCESSIBILITY CONTROLS</h3>

        <div className="divide-y divide-slate-800/80 space-y-4">
          {/* Control 1: Read Aloud / Text to Speech */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-sm text-white">Read Aloud (Text-to-Speech)</span>
              </div>
              <p className="text-xs text-slate-400 max-w-md">
                Automatically reads medicine names, scheduled doses, instructions, and low-stock alerts aloud.
              </p>
              {speechTestMsg && (
                <span className="text-[11px] text-emerald-400 block pt-1">{speechTestMsg}</span>
              )}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={handleTestSpeech}
                className="touch-target px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 rounded-xl transition-colors whitespace-nowrap"
              >
                Test Speech
              </button>

              <button
                type="button"
                onClick={() => updateAccessibility({ readAloud: !acc.readAloud, preset: 'custom' })}
                className={`touch-target w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                  acc.readAloud ? 'bg-cyan-500' : 'bg-slate-800'
                }`}
                aria-label="Toggle Read Aloud"
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                    acc.readAloud ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Control 2: Vibration & Haptic Alerts */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-teal-400" />
                <span className="font-bold text-sm text-white">Vibration & Haptic Alerts</span>
              </div>
              <p className="text-xs text-slate-400 max-w-md">
                Tactile feedback on smartphones and mobile web browsers for dosage reminders and dispense confirmation.
              </p>
              {vibrationTestMsg && (
                <span className="text-[11px] text-emerald-400 block pt-1">{vibrationTestMsg}</span>
              )}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={handleTestVibration}
                className="touch-target px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-teal-300 rounded-xl transition-colors whitespace-nowrap"
              >
                Test Vibration
              </button>

              <button
                type="button"
                onClick={() => updateAccessibility({ vibrationAlerts: !acc.vibrationAlerts, preset: 'custom' })}
                className={`touch-target w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                  acc.vibrationAlerts ? 'bg-teal-500' : 'bg-slate-800'
                }`}
                aria-label="Toggle Vibration Alerts"
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                    acc.vibrationAlerts ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Control 3: High Contrast Mode */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="font-bold text-sm text-white">High Contrast Mode</span>
              <p className="text-xs text-slate-400 max-w-md">
                Maximizes contrast ratios across all buttons, cards, and text for low-vision readability.
              </p>
            </div>

            <button
              type="button"
              onClick={() => updateAccessibility({ highContrast: !acc.highContrast, preset: 'custom' })}
              className={`touch-target w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                acc.highContrast ? 'bg-cyan-500' : 'bg-slate-800'
              }`}
              aria-label="Toggle High Contrast"
            >
              <span
                className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                  acc.highContrast ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Control 4: Large Text */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="font-bold text-sm text-white">Large Text Scale</span>
              <p className="text-xs text-slate-400 max-w-md">
                Scales baseline typography up by 18% throughout dashboard, medicine cards, and schedules.
              </p>
            </div>

            <button
              type="button"
              onClick={() => updateAccessibility({ largeText: !acc.largeText, preset: 'custom' })}
              className={`touch-target w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                acc.largeText ? 'bg-cyan-500' : 'bg-slate-800'
              }`}
              aria-label="Toggle Large Text"
            >
              <span
                className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                  acc.largeText ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Control 5: Reduced Motion */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="font-bold text-sm text-white">Reduce Animations</span>
              <p className="text-xs text-slate-400 max-w-md">
                Disables transitions and pulsing effects to minimize distraction and vestibular triggers.
              </p>
            </div>

            <button
              type="button"
              onClick={() => updateAccessibility({ reduceMotion: !acc.reduceMotion, preset: 'custom' })}
              className={`touch-target w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                acc.reduceMotion ? 'bg-cyan-500' : 'bg-slate-800'
              }`}
              aria-label="Toggle Reduce Motion"
            >
              <span
                className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                  acc.reduceMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
