import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Wifi,
  Bluetooth,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  Boxes,
  Terminal,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { playChime, triggerHaptic, speakText } from '../../utils/accessibility';

interface DemoSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DemoSimulatorModal: React.FC<DemoSimulatorModalProps> = ({ isOpen, onClose }) => {
  const { medicines, processEsp32Event, updateDevice, device } = useMediBox();
  const [selectedComp, setSelectedComp] = useState<number>(1);
  const [connectionType, setConnectionType] = useState<'wifi' | 'ble'>('wifi');
  const [lastDispatchedLog, setLastDispatchedLog] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const currentMedForComp = medicines.find((m) => m.compartment === selectedComp) || medicines[0];

  const handleSimulate = async (eventType: string) => {
    setIsProcessing(true);
    const targetComp = selectedComp;
    const targetMed = currentMedForComp;
    const now = new Date();
    const timestampStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    let payload: Record<string, unknown> = {};

    if (eventType === 'MEDICINE_TAKEN') {
      payload = {
        sensor: 'IR_PROXIMITY_DROP',
        servo_steps: 180,
        dispense_duration_ms: 380,
        ir_analog_reading: 12,
        battery_level: device.battery,
      };
      processEsp32Event({
        device_id: device.device_id,
        connection_type: connectionType,
        event_type: 'MEDICINE_TAKEN',
        compartment: targetComp,
        medicine_id: targetMed?.id,
        timestamp: `Today, ${timestampStr}`,
        payload,
      });

      try {
        fetch('/api/device/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            device_id: device.device_id,
            connection_type: connectionType,
            event_type: 'MEDICINE_TAKEN',
            compartment: targetComp,
            medicine_id: targetMed?.id,
            timestamp: now.toISOString(),
            payload,
          }),
        }).catch(() => {});
      } catch (e) {
        console.warn('API sync warning:', e);
      }
    } else if (eventType === 'COMPARTMENT_OPENED') {
      payload = { sensor: 'MAGNETIC_REED_SWITCH', state: 'OPEN', compartment: targetComp };
      processEsp32Event({
        device_id: device.device_id,
        connection_type: connectionType,
        event_type: 'COMPARTMENT_OPENED',
        compartment: targetComp,
        timestamp: `Today, ${timestampStr}`,
        payload,
      });
    } else if (eventType === 'BUZZER_TEST') {
      payload = { action: 'ACTIVE_BUZZER_PWM_BEEP', frequency_hz: 880, duration_ms: 400 };
      processEsp32Event({
        device_id: device.device_id,
        connection_type: connectionType,
        event_type: 'BUZZER_TEST',
        compartment: targetComp,
        timestamp: `Today, ${timestampStr}`,
        payload,
      });
    } else if (eventType === 'LOW_STOCK') {
      playChime('alert');
      triggerHaptic([300, 100, 300]);
      speakText('Attention: Low medicine stock detected in smart dispenser.');
    } else if (eventType === 'WIFI_RECONNECT') {
      updateDevice({ status: 'connected', connection_type: 'wifi', last_seen: 'Just now' });
      playChime('success');
    } else if (eventType === 'DISCONNECT') {
      updateDevice({ status: 'offline', last_seen: `Disconnected at ${timestampStr}` });
      playChime('alert');
    }

    const logEntry = JSON.stringify(
      {
        endpoint: 'POST /api/device/events',
        device_id: device.device_id,
        connection: connectionType.toUpperCase(),
        event: eventType,
        compartment: targetComp,
        medicine: targetMed?.name || 'Unknown',
        timestamp: now.toISOString(),
      },
      null,
      2
    );

    setLastDispatchedLog(logEntry);
    setTimeout(() => setIsProcessing(false), 250);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-[calc(100%-24px)] sm:w-full max-w-xl max-h-[calc(100vh-32px)] overflow-y-auto bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-5 sm:p-6 relative text-slate-100">
        <button
          onClick={onClose}
          className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">ESP32 Hardware Event Simulator</h2>
              <span className="text-[10px] uppercase font-mono font-medium text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                Hackathon 2026
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Trigger real-time IoT events as if dispatched from physical hardware.
            </p>
          </div>
        </div>

        {/* Configuration Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 p-3 rounded-xl bg-slate-900/40 border border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Compartment & Medicine:
            </label>
            <select
              value={selectedComp}
              onChange={(e) => setSelectedComp(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              {[1, 2, 3, 4, 5, 6].map((num) => {
                const med = medicines.find((m) => m.compartment === num);
                return (
                  <option key={num} value={num}>
                    Slot #{num} {med ? `(${med.name})` : '(Empty)'}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Protocol:
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConnectionType('wifi')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
                  connectionType === 'wifi'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Wifi className="w-3 h-3" />
                <span>Wi-Fi</span>
              </button>
              <button
                type="button"
                onClick={() => setConnectionType('ble')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
                  connectionType === 'ble'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Bluetooth className="w-3 h-3" />
                <span>BLE 5.0</span>
              </button>
            </div>
          </div>
        </div>

        {/* Simulation Actions */}
        <div className="space-y-2 mb-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            Hardware Sensor Actions:
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={() => handleSimulate('MEDICINE_TAKEN')}
              disabled={isProcessing}
              className="p-3 bg-slate-900/60 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-left rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2 font-medium text-xs text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>IR Sensor: Pill Taken</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 pl-6">
                Dispenses pill, decrements stock -1, updates adherence.
              </p>
            </button>

            <button
              onClick={() => handleSimulate('COMPARTMENT_OPENED')}
              disabled={isProcessing}
              className="p-3 bg-slate-900/60 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-left rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2 font-medium text-xs text-amber-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Safety: Lid Opened</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 pl-6">
                Triggers safety warning & alert chime.
              </p>
            </button>

            <button
              onClick={() => handleSimulate('BUZZER_TEST')}
              disabled={isProcessing}
              className="p-3 bg-slate-900/60 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-left rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2 font-medium text-xs text-cyan-400">
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>ESP32 Buzzer Beep</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 pl-6">
                Synthesizes 880Hz active buzzer & vibration.
              </p>
            </button>

            <button
              onClick={() => handleSimulate('LOW_STOCK')}
              disabled={isProcessing}
              className="p-3 bg-slate-900/60 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-left rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2 font-medium text-xs text-purple-400">
                <Boxes className="w-4 h-4 shrink-0" />
                <span>Low Stock Warning</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 pl-6">
                Fires inventory threshold notification.
              </p>
            </button>
          </div>
        </div>

        {/* Live Terminal Output */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
              <Terminal className="w-3 h-3 text-cyan-400" />
              Raw Webhook Log:
            </span>
            <span className="text-[10px] font-mono text-slate-400">POST /api/device/events</span>
          </div>

          <pre className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-[11px] font-mono text-emerald-400 overflow-x-auto max-h-32">
            {lastDispatchedLog ||
              '// Click an action above to inspect the dispatched JSON packet...'}
          </pre>
        </div>

        <div className="mt-4 pt-2.5 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="touch-target px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
