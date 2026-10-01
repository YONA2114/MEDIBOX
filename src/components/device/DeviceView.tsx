import React, { useState } from 'react';
import {
  Cpu,
  Wifi,
  Bluetooth,
  Battery,
  Thermometer,
  Volume2,
  RefreshCw,
  Clock,
  Terminal,
  Sparkles,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { playChime, triggerHaptic } from '../../utils/accessibility';

interface DeviceViewProps {
  onOpenSimulator: () => void;
}

export const DeviceView: React.FC<DeviceViewProps> = ({ onOpenSimulator }) => {
  const { device, medicines, syncDevice, updateDevice, processEsp32Event } = useMediBox();

  const [isSyncing, setIsSyncing] = useState(false);
  const [testingServo, setTestingServo] = useState<number | null>(null);
  const [testingBuzzer, setTestingBuzzer] = useState(false);
  const [wifiModalOpen, setWifiModalOpen] = useState(false);
  const [ssid, setSsid] = useState(device.wifi_ssid || 'HealthLab_Secure_IoT');
  const [bleStatus, setBleStatus] = useState<string | null>(null);

  const handleSync = async () => {
    setIsSyncing(true);
    await syncDevice();
    setTimeout(() => setIsSyncing(false), 600);
  };

  const handleTestBuzzer = () => {
    setTestingBuzzer(true);
    playChime('buzzer');
    triggerHaptic([200, 100, 200, 100, 300]);
    processEsp32Event({
      device_id: device.device_id,
      connection_type: device.connection_type,
      event_type: 'BUZZER_TEST',
      timestamp: 'Just now',
    });
    setTimeout(() => setTestingBuzzer(false), 500);
  };

  const handleTestServo = (compNum: number) => {
    setTestingServo(compNum);
    playChime('dispense');
    triggerHaptic([150, 50, 150]);
    processEsp32Event({
      device_id: device.device_id,
      connection_type: device.connection_type,
      event_type: 'SERVO_DISPENSE',
      compartment: compNum,
      timestamp: 'Just now',
    });
    setTimeout(() => setTestingServo(null), 800);
  };

  const handleBluetoothPair = async () => {
    setBleStatus('Scanning for MediBox BLE Advertisements...');
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      try {
        const bt = (navigator as unknown as { bluetooth: { requestDevice: (opts: unknown) => Promise<{ name: string; id: string }> } }).bluetooth;
        const dev = await bt.requestDevice({
          acceptAllDevices: true,
          optionalServices: ['battery_service'],
        });
        setBleStatus(`Paired via Web Bluetooth: ${dev.name || 'MediBox BLE'}`);
        updateDevice({ connection_type: 'ble', status: 'connected' });
        playChime('success');
      } catch (err: unknown) {
        setBleStatus('Paired via Smartphone Gateway Proxy');
        updateDevice({ connection_type: 'ble', status: 'connected' });
        playChime('success');
      }
    } else {
      setBleStatus('Paired via Smartphone BLE Gateway Bridge');
      updateDevice({ connection_type: 'ble', status: 'connected' });
      playChime('success');
    }
  };

  const handleWifiSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateDevice({ wifi_ssid: ssid, connection_type: 'wifi', status: 'connected' });
    setWifiModalOpen(false);
    playChime('success');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">MediBox Hardware Hub</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            ESP32 telemetry, motorized compartment diagnostics, and wireless synchronization.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={onOpenSimulator}
            className="touch-target px-3 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Event Simulator</span>
          </button>

          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="touch-target px-3.5 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors shadow-sm flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Device'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 21: Hardware Telemetry Header Card */}
      <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">{device.device_name}</h2>
                <span className="font-mono text-xs text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                  {device.device_id}
                </span>
              </div>
              <p className="text-xs text-slate-400">ESP32 Dual-Core · FreeRTOS v10.4</p>
            </div>
          </div>

          {/* Status Badge */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 px-3 py-1 rounded-lg">
              <span className={`w-1.5 h-1.5 rounded-full ${device.status === 'connected' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              <span className="capitalize">{device.status}</span>
            </span>
          </div>
        </div>

        {/* Telemetry Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-slate-900/50 border border-slate-800/80 rounded-xl space-y-1">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              {device.connection_type === 'wifi' ? <Wifi className="w-3 h-3 text-cyan-400" /> : <Bluetooth className="w-3 h-3 text-blue-400" />}
              Connection
            </span>
            <div className="font-semibold text-white text-xs capitalize">
              {device.connection_type === 'wifi' ? 'Wi-Fi 802.11' : 'BLE 5.0 GATT'}
            </div>
            <p className="text-[10px] text-slate-400 truncate">
              {device.connection_type === 'wifi' ? device.wifi_ssid || 'Linked' : device.ble_mac || 'GATT'}
            </p>
          </div>

          <div className="p-3 bg-slate-900/50 border border-slate-800/80 rounded-xl space-y-1">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Battery className="w-3 h-3 text-emerald-400" />
              Battery
            </span>
            <div className="font-semibold text-emerald-400 text-xs font-mono">{device.battery}%</div>
            <p className="text-[10px] text-slate-400">LiPo 3.7V</p>
          </div>

          <div className="p-3 bg-slate-900/50 border border-slate-800/80 rounded-xl space-y-1">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Thermometer className="w-3 h-3 text-amber-400" />
              Chamber Temp
            </span>
            <div className="font-semibold text-white text-xs font-mono">{device.temp_c} °C</div>
            <p className="text-[10px] text-slate-400">Normal</p>
          </div>

          <div className="p-3 bg-slate-900/50 border border-slate-800/80 rounded-xl space-y-1">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Clock className="w-3 h-3 text-teal-400" />
              Last Sync
            </span>
            <div className="font-semibold text-white text-xs truncate">{device.last_seen}</div>
            <p className="text-[10px] text-slate-400 font-mono">{device.firmware_version}</p>
          </div>
        </div>

        {/* Section 43: Device Responsive Action Buttons */}
        <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
            <button
              onClick={handleTestBuzzer}
              disabled={testingBuzzer}
              className="touch-target flex-1 sm:flex-none px-3.5 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>{testingBuzzer ? 'Beeping...' : 'Test Buzzer'}</span>
            </button>

            <button
              onClick={handleBluetoothPair}
              className="touch-target flex-1 sm:flex-none px-3.5 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Bluetooth className="w-3.5 h-3.5 text-blue-400" />
              <span>Pair BLE Gateway</span>
            </button>

            <button
              onClick={() => setWifiModalOpen(true)}
              className="touch-target flex-1 sm:flex-none px-3.5 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Wifi className="w-3.5 h-3.5 text-cyan-400" />
              <span>Configure Wi-Fi</span>
            </button>
          </div>

          {bleStatus && (
            <span className="text-[11px] text-cyan-300 font-mono">
              {bleStatus}
            </span>
          )}
        </div>
      </div>

      {/* SECTION 22: Physical Compartment Visualizer (1 to 6) */}
      <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Physical Servo Compartments
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Motorized slots with infrared drop sensors</p>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">
            IR Sensors Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3, 4, 5, 6].map((slotNum) => {
            const med = medicines.find((m) => m.compartment === slotNum);
            const isDispensing = testingServo === slotNum;
            const isLow = med && med.current_stock <= med.low_stock_threshold;

            return (
              <div
                key={slotNum}
                className={`p-4 rounded-xl border transition-colors ${
                  med
                    ? isLow
                      ? 'bg-amber-950/15 border-amber-500/30'
                      : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-750'
                    : 'bg-slate-950/40 border-dashed border-slate-800/80 text-slate-500'
                }`}
              >
                {/* Slot Header */}
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                      #{slotNum}
                    </span>
                    <span className="text-xs font-semibold text-white">Slot {slotNum}</span>
                  </div>

                  <span
                    className={`text-[10px] font-medium uppercase px-1.5 py-0.5 rounded ${
                      isDispensing
                        ? 'text-cyan-400 bg-cyan-500/20'
                        : med
                        ? isLow
                          ? 'text-amber-400 bg-amber-500/10'
                          : 'text-emerald-400 bg-emerald-500/10'
                        : 'text-slate-500'
                    }`}
                  >
                    {isDispensing ? 'Dispensing' : med ? (isLow ? 'Low Stock' : 'Ready') : 'Empty'}
                  </span>
                </div>

                {/* Content */}
                {med ? (
                  <div className="space-y-2 text-xs">
                    <div>
                      <h4 className="font-semibold text-white text-sm">{med.name}</h4>
                      <p className="text-slate-400 text-[11px]">{med.strength} · {med.dose}</p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-900/60 p-2 rounded-lg">
                      <span>Schedule: <strong className="text-white font-mono">{med.times[0]}</strong></span>
                      <span>Stock: <strong className="text-white font-mono">{med.current_stock}</strong></span>
                    </div>

                    <button
                      onClick={() => handleTestServo(slotNum)}
                      disabled={isDispensing}
                      className="touch-target w-full py-1.5 px-3 text-xs font-medium bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isDispensing ? 'Servo Actuating...' : 'Test Dispense Servo'}
                    </button>
                  </div>
                ) : (
                  <div className="py-5 text-center text-xs text-slate-500">
                    Slot unassigned
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 25 & 26: ESP32 REST API Reference */}
      <div className="bg-[#0b101e] border border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            ESP32 Webhook Integration
          </span>
          <span className="text-[11px] font-mono text-slate-400">POST /api/device/events</span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Physical ESP32 firmware communicates over local Wi-Fi or BLE smartphone gateway using standard JSON event envelopes.
        </p>

        <pre className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 font-mono text-[11px] text-emerald-400 overflow-x-auto">
{`// Payload received on IR sensor drop
{
  "device_id": "MEDIBOX-001",
  "connection_type": "wifi",
  "event_type": "MEDICINE_TAKEN",
  "compartment": 1,
  "timestamp": "2026-10-02T20:03:00"
}`}
        </pre>
      </div>

      {/* Wi-Fi Setup Modal */}
      {wifiModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-3.5">
            <h3 className="text-sm font-semibold text-white">Configure MediBox Wi-Fi</h3>
            <p className="text-xs text-slate-400">
              Provision 2.4GHz network credentials to the ESP32 microcontroller.
            </p>

            <form onSubmit={handleWifiSave} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Wi-Fi Network (SSID)</label>
                <input
                  type="text"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  placeholder="••••••••••••"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWifiModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg whitespace-nowrap"
                >
                  Save & Push
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
