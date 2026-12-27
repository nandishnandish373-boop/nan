import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Bluetooth,
  QrCode,
  Upload,
  Smartphone,
  Watch,
  AlertCircle,
  Unplug,
  HeartPulse,
  BatteryCharging,
  Footprints,
  Moon,
  Flame,
  Clock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Mic,
  MicOff,
  Send,
  Copy,
  Check,
  Code2,
  Wifi,
  CheckCircle2,
  MapPin,
  ExternalLink,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { todayDateStr } from '../types';
import { ConnectPortal3D } from '../components/ConnectPortal3D';
import {
  SMARTWATCH_ADAPTERS,
  WATCH_BRAND_GROUPS,
  type WatchBrandGroup,
  type WatchBrandId,
} from '../data/smartwatchAdapters';
import { ANDROID_COMPANION_FILES, HEALTH_CONNECT_PERMISSIONS } from '../data/androidCompanionSpec';
import {
  approvePairingSession,
  createPairingSession,
  getPairingSessionStatus,
  pullHealthConnectRecords,
  revokePairingSession,
  sendConnectCommand,
  transcribeAudioClip,
  type PairingSessionCreated,
  type PairingSessionStatus,
} from '../lib/api';

interface BleCharacteristicLike {
  readValue: () => Promise<DataView>;
  startNotifications: () => Promise<unknown>;
  stopNotifications?: () => Promise<unknown>;
  addEventListener: (evt: string, cb: (e: { target: { value: DataView } }) => void) => void;
}

interface BleServiceLike {
  getCharacteristic: (char: string | number) => Promise<BleCharacteristicLike>;
}

interface BleGattServerLike {
  connected?: boolean;
  connect: () => Promise<BleGattServerLike>;
  disconnect: () => void;
  getPrimaryService: (service: string | number) => Promise<BleServiceLike>;
}

interface BleDeviceLike {
  name?: string;
  gatt?: BleGattServerLike;
  addEventListener?: (evt: string, cb: () => void) => void;
}

interface BluetoothNavigator extends Navigator {
  bluetooth?: {
    requestDevice: (opts: {
      filters?: { services?: (string | number)[]; namePrefix?: string }[];
      acceptAllDevices?: boolean;
      optionalServices?: (string | number)[];
    }) => Promise<BleDeviceLike>;
  };
}

type ConnectTab = 'ble' | 'qr' | 'health' | 'android';

const QUICK_CONNECT_CMDS = [
  'Scan for Bluetooth devices',
  'Show my heart rate',
  'How many steps did I walk?',
  'Analyze my sleep',
  'Show my recovery',
  'Synchronize my phone',
];

function decodeUtf8(dv: DataView): string {
  const bytes = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
  return new TextDecoder('utf-8').decode(bytes).replace(/\0/g, '').trim();
}

export function ConnectPage() {
  const {
    user,
    profile,
    bodyLogs,
    workouts,
    devices,
    addBodyLog,
    saveDeviceState,
    removeDeviceState,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<ConnectTab>('ble');
  const [highlightMetric, setHighlightMetric] = useState<string | null>(null);

  // Real Web Bluetooth BLE state
  const [bleDevice, setBleDevice] = useState<BleDeviceLike | null>(null);
  const [bleDeviceName, setBleDeviceName] = useState<string | null>(null);
  const [bleManufacturer, setBleManufacturer] = useState<string | null>(null);
  const [bleModel, setBleModel] = useState<string | null>(null);
  const [bleConnected, setBleConnected] = useState(false);
  const [bleScanning, setBleScanning] = useState(false);
  const [liveBpm, setLiveBpm] = useState<number | null>(null);
  const [batteryPct, setBatteryPct] = useState<number | null>(null);
  const [lastBleSyncIso, setLastBleSyncIso] = useState<string | null>(null);
  const [bleStatus, setBleStatus] = useState('');
  const [blePolicyBlocked, setBlePolicyBlocked] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<WatchBrandId>('universal_ble');
  const [brandGroup, setBrandGroup] = useState<WatchBrandGroup>('all');
  const [brandSearch, setBrandSearch] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Secure QR Phone Pairing state
  const [pairSession, setPairSession] = useState<PairingSessionCreated | null>(null);
  const [pairStatus, setPairStatus] = useState<PairingSessionStatus | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [syncingPhone, setSyncingPhone] = useState(false);
  const [pairCountdownSec, setPairCountdownSec] = useState(0);

  // If user opened a scanned QR URL on their phone (?pairSession=...&pairToken=...)
  const [incomingPairParams, setIncomingPairParams] = useState<{ sessionId: string; token: string } | null>(null);
  const [approveDeviceName, setApproveDeviceName] = useState('My Android Phone');
  const [approveResult, setApproveResult] = useState<string | null>(null);

  // File Import & Kotlin Companion UI
  const [importStatus, setImportStatus] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [activeCodeFile, setActiveCodeFile] = useState(ANDROID_COMPANION_FILES[2].filename);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  // JARVIS Connect Command Bar
  const [cmdInput, setCmdInput] = useState('');
  const [cmdLoading, setCmdLoading] = useState(false);
  const [jarvisReply, setJarvisReply] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const bleSupported =
    typeof navigator !== 'undefined' && Boolean((navigator as BluetoothNavigator).bluetooth);

  const isInIframe = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  const standaloneUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return window.location.origin + window.location.pathname;
  }, []);

  // Pre-detect if the hosting iframe Permissions-Policy explicitly disallows bluetooth
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const docAny = document as Document & {
      permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
      featurePolicy?: { allowsFeature?: (feature: string) => boolean };
    };
    const policy = docAny.permissionsPolicy || docAny.featurePolicy;
    if (policy?.allowsFeature) {
      try {
        if (!policy.allowsFeature('bluetooth')) {
          setBlePolicyBlocked(true);
        }
      } catch {
        // Ignore browser feature detection quirks
      }
    }
  }, []);

  // Detect scanned QR pairing parameters in URL query string
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get('pairSession');
    const tok = params.get('pairToken');
    if (sid && tok) {
      setIncomingPairParams({ sessionId: sid, token: tok });
      setActiveTab('qr');
    }
  }, []);

  // Poll QR session status every 4s ONLY while pending
  useEffect(() => {
    if (!pairSession || !user) return;
    const isPending = !pairStatus || pairStatus.status === 'pending';
    if (!isPending) return;

    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.floor((pairSession.expiresAt - Date.now()) / 1000));
      setPairCountdownSec(left);
      void getPairingSessionStatus(pairSession.sessionId, user.uid)
        .then((st) => {
          setPairStatus(st);
          if (st.status === 'approved') {
            showToast(`Paired with ${st.deviceName || 'Android Phone'}!`);
            void saveDeviceState(`phone_${st.sessionId}`, {
              provider: 'android_companion_qr',
              label: st.deviceName || 'Android Phone',
              status: 'connected',
              lastSyncAt: st.lastSyncAt || new Date().toISOString(),
              lastSummary: 'Secure QR-paired Android Health Connect bridge authorized.',
            });
          }
        })
        .catch(() => {
          // Session cleared or server restarted
        });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [pairSession, pairStatus, user, saveDeviceState, showToast]);

  // Derived latest authorized synced metrics from Firestore (NEVER invented!)
  const latestBody = useMemo(() => bodyLogs[0] ?? null, [bodyLogs]);
  const latestWithSteps = useMemo(() => bodyLogs.find((b) => typeof b.steps === 'number') ?? null, [bodyLogs]);
  const latestWithSleep = useMemo(() => bodyLogs.find((b) => typeof b.sleepHours === 'number') ?? null, [bodyLogs]);
  const latestWithCals = useMemo(() => bodyLogs.find((b) => typeof b.caloriesBurned === 'number') ?? null, [bodyLogs]);
  const latestWithHr = useMemo(() => bodyLogs.find((b) => typeof b.restingHr === 'number') ?? null, [bodyLogs]);
  const todayWorkoutMin = useMemo(() => {
    const t = todayDateStr();
    return workouts.filter((w) => w.date === t).reduce((s, w) => s + (w.durationMin || 0), 0);
  }, [workouts]);

  const phoneLinked = pairStatus?.status === 'approved';
  const phoneName = pairStatus?.deviceName || null;

  // === REAL WEB BLUETOOTH GATT CONNECTION (0x180D, 0x180F, 0x180A) ===
  const scanAndPairBle = async (brandFilter?: WatchBrandId, scanAll = false) => {
    setBleStatus('');
    const nav = navigator as BluetoothNavigator;
    if (!nav.bluetooth) {
      setBleStatus(
        'Web Bluetooth is not supported in this browser. Use Chrome or Edge on Android/Desktop, or connect via the Android Companion app.'
      );
      return;
    }
    setBleScanning(true);
    try {
      const adapter = brandFilter ? SMARTWATCH_ADAPTERS.find((a) => a.id === brandFilter) : undefined;
      const optionalServices = ['heart_rate', 'battery_service', 'device_information'];
      const requestOpts =
        scanAll || brandFilter === 'universal_ble'
          ? {
              acceptAllDevices: true,
              optionalServices,
            }
          : adapter && adapter.namePrefixes.length > 0
          ? {
              filters: adapter.namePrefixes.map((p) => ({ namePrefix: p })),
              optionalServices,
            }
          : {
              filters: [{ services: ['heart_rate'] }],
              optionalServices,
            };

      const device = await nav.bluetooth.requestDevice(requestOpts);
      const name = device.name || 'BLE Wearable';
      setBleDevice(device);
      setBleDeviceName(name);
      setBleStatus(`Connecting to ${name}...`);

      device.addEventListener?.('gattserverdisconnected', () => {
        setBleConnected(false);
        setLiveBpm(null);
        setBleStatus(`${name} disconnected.`);
      });

      const server = await device.gatt?.connect();
      if (!server) throw new Error('Could not open GATT server connection.');
      setBleConnected(true);

      const servicesFound: string[] = [];

      // 1. Heart Rate Service (0x180D)
      try {
        const hrService = await server.getPrimaryService('heart_rate');
        const hrChar = await hrService.getCharacteristic('heart_rate_measurement');
        await hrChar.startNotifications();
        hrChar.addEventListener('characteristicvaluechanged', (event) => {
          const dv = event.target.value;
          const flags = dv.getUint8(0);
          const bpm = flags & 0x01 ? dv.getUint16(1, true) : dv.getUint8(1);
          setLiveBpm(bpm);
          setLastBleSyncIso(new Date().toISOString());
        });
        servicesFound.push('Heart Rate (0x180D)');
      } catch {
        // Watch does not expose standard 0x180D
      }

      // 2. Battery Service (0x180F)
      try {
        const batService = await server.getPrimaryService('battery_service');
        const batChar = await batService.getCharacteristic('battery_level');
        const dv = await batChar.readValue();
        setBatteryPct(dv.getUint8(0));
        servicesFound.push('Battery (0x180F)');
      } catch {
        setBatteryPct(null);
      }

      // 3. Device Information Service (0x180A)
      try {
        const infoService = await server.getPrimaryService('device_information');
        try {
          const mfg = await infoService.getCharacteristic('manufacturer_name_string');
          setBleManufacturer(decodeUtf8(await mfg.readValue()));
        } catch {
          setBleManufacturer(null);
        }
        try {
          const mod = await infoService.getCharacteristic('model_number_string');
          setBleModel(decodeUtf8(await mod.readValue()));
        } catch {
          setBleModel(null);
        }
        servicesFound.push('Device Info (0x180A)');
      } catch {
        setBleManufacturer(null);
        setBleModel(null);
      }

      const nowIso = new Date().toISOString();
      setLastBleSyncIso(nowIso);
      const summary =
        servicesFound.length > 0
          ? `Connected standard GATT services: ${servicesFound.join(', ')}.`
          : 'Connected via BLE, but no standard 0x180D/0x180F/0x180A health services were exposed. Use Health Connect for this model.';

      await saveDeviceState('ble_hr', {
        provider: 'web_bluetooth_gatt',
        label: name,
        status: 'connected',
        lastSyncAt: nowIso,
        lastSummary: summary,
      });
      setBleStatus(summary);
      showToast(`Connected to ${name}.`);
    } catch (err) {
      setBleConnected(false);
      const rawMsg = err instanceof Error ? err.message : 'Bluetooth pairing cancelled or unavailable.';
      if (/permissions policy|disallowed by permissions|securityerror/i.test(rawMsg)) {
        setBlePolicyBlocked(true);
        setBleStatus(
          'Web Bluetooth is blocked inside this embedded preview iframe by browser Permissions-Policy. Open the app directly in a standalone Chrome or Edge tab (link below) to pair your watch, or use QR Phone Pairing / Health Connect Import right here.'
        );
      } else {
        setBleStatus(rawMsg);
      }
    } finally {
      setBleScanning(false);
    }
  };

  const disconnectBle = async () => {
    try {
      bleDevice?.gatt?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    setBleConnected(false);
    setLiveBpm(null);
    setBatteryPct(null);
    setBleStatus('Bluetooth device disconnected.');
    await saveDeviceState('ble_hr', {
      provider: 'web_bluetooth_gatt',
      label: bleDeviceName || 'BLE Wearable',
      status: 'disconnected',
      lastSyncAt: lastBleSyncIso || new Date().toISOString(),
      lastSummary: 'Disconnected by user.',
    });
    showToast('Bluetooth device disconnected.');
  };

  const saveCurrentBpm = async () => {
    if (liveBpm === null) return;
    await addBodyLog({
      date: todayDateStr(),
      restingHr: liveBpm,
      source: 'bluetooth_hr',
    });
  };

  // === SECURE QR PAIRING FLOW ===
  const generateQrCode = async () => {
    if (!user) return;
    setQrLoading(true);
    try {
      const created = await createPairingSession(user.uid, profile?.displayName || 'Athlete');
      setPairSession(created);
      setPairStatus({
        sessionId: created.sessionId,
        status: 'pending',
        deviceName: null,
        platform: null,
        expiresAt: created.expiresAt,
        lastSyncAt: null,
        pendingRecordsCount: 0,
      });
      setPairCountdownSec(Math.floor((created.expiresAt - Date.now()) / 1000));
      const dataUrl = await QRCode.toDataURL(created.pairUrl, {
        width: 240,
        margin: 2,
        color: { dark: '#10b981', light: '#050809' },
      });
      setQrDataUrl(dataUrl);
      showToast('Secure 5-minute QR pairing code generated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create pairing QR code.');
    } finally {
      setQrLoading(false);
    }
  };

  const handleApproveIncomingPair = async () => {
    if (!incomingPairParams) return;
    try {
      const res = await approvePairingSession({
        sessionId: incomingPairParams.sessionId,
        token: incomingPairParams.token,
        deviceName: approveDeviceName.trim() || 'Android Phone',
        platform: 'android',
      });
      setApproveResult(
        `Paired successfully as "${res.deviceName}". Return to your desktop dashboard to view connection status. (Companion sync key issued for Health Connect.)`
      );
      showToast('Phone pairing approved!');
      // Clear sensitive token from URL bar
      window.history.replaceState({}, '', window.location.pathname);
    } catch (err) {
      setApproveResult(err instanceof Error ? err.message : 'Pairing approval failed.');
    }
  };

  const handleSyncPhoneNow = async () => {
    if (!pairSession || !user) return;
    setSyncingPhone(true);
    try {
      const { records, lastSyncAt } = await pullHealthConnectRecords(pairSession.sessionId, user.uid);
      if (records.length === 0) {
        showToast('No new records pushed from Android companion yet.');
      } else {
        for (const r of records) {
          await addBodyLog({
            date: r.date,
            steps: r.steps,
            restingHr: r.heartRate,
            sleepHours: r.sleepHours,
            caloriesBurned: r.activeCalories,
            weightKg: r.weightKg,
            source: 'wearable_import',
          });
        }
        showToast(`Synced ${records.length} record(s) from Android Health Connect.`);
      }
      setPairStatus((prev) =>
        prev ? { ...prev, lastSyncAt: lastSyncAt || prev.lastSyncAt, pendingRecordsCount: 0 } : prev
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingPhone(false);
    }
  };

  const handleRevokePair = async () => {
    if (!pairSession || !user) return;
    try {
      await revokePairingSession(pairSession.sessionId, user.uid);
      setPairStatus((prev) => (prev ? { ...prev, status: 'revoked' } : null));
      setQrDataUrl(null);
      await removeDeviceState(`phone_${pairSession.sessionId}`);
      showToast('Phone pairing revoked.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to revoke pairing.');
    }
  };

  // === FILE IMPORT (CSV / JSON) ===
  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setImportStatus('');
    try {
      const text = await file.text();
      let imported = 0;

      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text) as Record<string, unknown> | Record<string, unknown>[];
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        for (const r of rows.slice(0, 30)) {
          const dateStr =
            typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : todayDateStr();
          await addBodyLog({
            date: dateStr,
            steps: Number.isFinite(Number(r.steps)) ? Number(r.steps) : undefined,
            restingHr: Number.isFinite(Number(r.restingHr ?? r.heartRate))
              ? Number(r.restingHr ?? r.heartRate)
              : undefined,
            sleepHours: Number.isFinite(Number(r.sleepHours)) ? Number(r.sleepHours) : undefined,
            caloriesBurned: Number.isFinite(Number(r.caloriesBurned ?? r.activeCalories ?? r.activeEnergy))
              ? Number(r.caloriesBurned ?? r.activeCalories ?? r.activeEnergy)
              : undefined,
            weightKg: Number.isFinite(Number(r.weightKg)) ? Number(r.weightKg) : undefined,
            hydrationL: Number.isFinite(Number(r.hydrationL)) ? Number(r.hydrationL) : undefined,
            source: 'wearable_import',
          });
          imported++;
        }
      } else {
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const headers = lines[0]?.split(',').map((h) => h.trim().toLowerCase()) || [];
        for (const line of lines.slice(1, 31)) {
          const cols = line.split(',').map((c) => c.trim());
          const map: Record<string, string> = {};
          headers.forEach((h, i) => {
            map[h] = cols[i] ?? '';
          });
          const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(map.date || '') ? map.date : todayDateStr();
          await addBodyLog({
            date: dateStr,
            steps: map.steps ? Number(map.steps) : undefined,
            restingHr: map.restinghr || map.hr ? Number(map.restinghr || map.hr) : undefined,
            sleepHours: map.sleephours || map.sleep ? Number(map.sleephours || map.sleep) : undefined,
            caloriesBurned:
              map.caloriesburned || map.calories || map.activecalories
                ? Number(map.caloriesburned || map.calories || map.activecalories)
                : undefined,
            source: 'wearable_import',
          });
          imported++;
        }
      }

      const nowIso = new Date().toISOString();
      await saveDeviceState('file_import', {
        provider: 'health_export_import',
        label: `Imported file: ${file.name}`,
        status: 'connected',
        lastSyncAt: nowIso,
        lastSummary: `Imported ${imported} real record(s) from ${file.name}.`,
      });
      setImportStatus(`Successfully imported ${imported} record(s) into Body Intelligence.`);
      showToast(`Imported ${imported} wearable record(s).`);
    } catch {
      setImportStatus(
        'Could not parse file. Upload valid JSON or CSV with date,steps,restingHr,sleepHours,caloriesBurned columns.'
      );
    }
  };

  // === JARVIS CONNECT COMMANDS ===
  const executeConnectCommand = async (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    setCmdLoading(true);
    setCmdInput('');
    try {
      const snapshot = {
        bleConnected,
        bleDeviceName,
        liveBpm,
        batteryPct,
        phoneLinked,
        phoneName,
        lastBleSyncIso,
        latestSyncedSteps: latestWithSteps ? { value: latestWithSteps.steps, date: latestWithSteps.date } : null,
        latestSyncedSleepHours: latestWithSleep
          ? { value: latestWithSleep.sleepHours, date: latestWithSleep.date }
          : null,
        latestSyncedRestingHr: latestWithHr ? { value: latestWithHr.restingHr, date: latestWithHr.date } : null,
        latestSyncedCalories: latestWithCals
          ? { value: latestWithCals.caloriesBurned, date: latestWithCals.date }
          : null,
        latestFatigueScore: latestBody?.fatigueScore ?? null,
        latestSorenessScore: latestBody?.sorenessScore ?? null,
        todayWorkoutMin,
      };
      const res = await sendConnectCommand({ command: cmd, snapshot });
      setJarvisReply(res.reply);

      switch (res.action) {
        case 'scan_ble':
          setActiveTab('ble');
          void scanAndPairBle();
          break;
        case 'disconnect_ble':
          void disconnectBle();
          break;
        case 'create_qr':
          setActiveTab('qr');
          void generateQrCode();
          break;
        case 'sync_phone':
          setActiveTab('qr');
          void handleSyncPhoneNow();
          break;
        case 'focus_hr':
          setHighlightMetric('hr');
          break;
        case 'focus_steps':
          setHighlightMetric('steps');
          break;
        case 'focus_sleep':
          setHighlightMetric('sleep');
          break;
        case 'focus_recovery':
          setHighlightMetric('recovery');
          break;
      }
    } catch (err) {
      setJarvisReply(err instanceof Error ? err.message : 'JARVIS Connect command failed.');
    } finally {
      setCmdLoading(false);
    }
  };

  const toggleVoiceCommand = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          if (!base64) return;
          setCmdLoading(true);
          try {
            const transcript = await transcribeAudioClip(base64, blob.type || 'audio/webm');
            if (transcript) await executeConnectCommand(transcript);
          } catch (e) {
            setJarvisReply(e instanceof Error ? e.message : 'Voice transcription failed.');
          } finally {
            setCmdLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      showToast('Listening for JARVIS Connect command...');
    } catch {
      showToast('Microphone permission denied or unavailable.');
    }
  };

  const copyCode = async (filename: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedFile(filename);
      window.setTimeout(() => setCopiedFile(null), 1800);
      showToast(`Copied ${filename}`);
    } catch {
      showToast('Clipboard permission unavailable.');
    }
  };

  const activeAdapter = SMARTWATCH_ADAPTERS.find((a) => a.id === selectedBrand) ?? SMARTWATCH_ADAPTERS[0];
  const filteredAdapters = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    return SMARTWATCH_ADAPTERS.filter((a) => {
      const groupOk = brandGroup === 'all' || a.group === brandGroup;
      const searchOk =
        !q ||
        a.brand.toLowerCase().includes(q) ||
        a.companionApp.toLowerCase().includes(q) ||
        a.namePrefixes.some((p) => p.toLowerCase().includes(q));
      return groupOk && searchOk;
    });
  }, [brandGroup, brandSearch]);
  const currentCodeObj =
    ANDROID_COMPANION_FILES.find((f) => f.filename === activeCodeFile) ?? ANDROID_COMPANION_FILES[0];

  const cardRing = (key: string) =>
    highlightMetric === key
      ? 'border-emerald-400 bg-emerald-500/12'
      : 'border-emerald-500/15 bg-black/40';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            ONE PIECE CONNECT
          </h1>
          <p className="text-sm text-zinc-400">
            Android phone QR pairing, Web Bluetooth BLE watches (0x180D / 0x180F / 0x180A), Health Connect & JARVIS
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-300">
          <span className={bleConnected ? 'text-emerald-300' : 'text-zinc-500'}>
            BLE: {bleConnected ? 'LIVE' : 'IDLE'}
          </span>
          <span className="text-zinc-700">|</span>
          <span className={phoneLinked ? 'text-emerald-300' : 'text-zinc-500'}>
            PHONE: {phoneLinked ? 'LINKED' : 'UNLINKED'}
          </span>
        </div>
      </div>

      {/* Cinematic 3D Connection Portal */}
      <ConnectPortal3D
        bleConnected={bleConnected}
        bleScanning={bleScanning}
        bleDeviceName={bleDeviceName}
        liveBpm={liveBpm}
        batteryPct={batteryPct}
        phoneLinked={phoneLinked}
        phoneName={phoneName}
      />

      {/* Incoming QR Approval Banner when opened via scanned QR link */}
      {incomingPairParams && (
        <div className="glass-panel rounded-2xl p-5 border border-emerald-400/50 space-y-3">
          <div className="flex items-center gap-2 text-emerald-300 font-display text-base font-semibold">
            <QrCode className="w-5 h-5" />
            Approve Secure Phone Pairing
          </div>
          <p className="text-xs text-zinc-300">
            A ONE PIECE desktop session requested to link with this device (Session{' '}
            <code className="font-mono text-emerald-200">{incomingPairParams.sessionId}</code>).
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={approveDeviceName}
              onChange={(e) => setApproveDeviceName(e.target.value)}
              placeholder="Device name (e.g. Pixel 9 / Galaxy S24)"
              className="flex-1 rounded-xl bg-black/60 border border-emerald-500/25 px-3 py-2 text-xs text-white outline-none"
            />
            <button
              type="button"
              onClick={() => void handleApproveIncomingPair()}
              className="px-5 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
            >
              Approve Pairing
            </button>
          </div>
          {approveResult && <p className="text-xs text-emerald-200">{approveResult}</p>}
        </div>
      )}

      {/* JARVIS AI Connect Voice / Text Command Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="flex-1 flex items-center gap-2 rounded-xl bg-black/55 border border-emerald-500/25 px-3 py-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void executeConnectCommand(cmdInput);
                }
              }}
              placeholder='Ask JARVIS: "Scan for Bluetooth devices", "Show my heart rate", "Analyze my sleep"...'
              className="flex-1 bg-transparent text-xs sm:text-sm text-white outline-none placeholder:text-zinc-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void toggleVoiceCommand()}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                recording
                  ? 'bg-red-500/20 border-red-400 text-red-200'
                  : 'bg-black/45 border-emerald-500/25 text-zinc-200 hover:border-emerald-400'
              }`}
            >
              {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-400" />}
              {recording ? 'Stop' : 'Voice'}
            </button>
            <button
              type="button"
              disabled={cmdLoading || !cmdInput.trim()}
              onClick={() => void executeConnectCommand(cmdInput)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-45 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {cmdLoading ? 'Running...' : 'Ask'}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_CONNECT_CMDS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void executeConnectCommand(q)}
              className="px-2.5 py-1 rounded-lg text-[11px] bg-black/40 border border-emerald-500/15 text-zinc-300 hover:border-emerald-400/50 hover:text-emerald-200 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
        {jarvisReply && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-100 leading-relaxed">
            <span className="font-semibold text-emerald-300 mr-1.5">JARVIS:</span>
            {jarvisReply}
          </div>
        )}
      </div>

      {/* Live vs Synced Health Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className={`rounded-2xl p-4 border transition-colors ${cardRing('hr')}`}>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase">
            <span className="text-zinc-400 flex items-center gap-1">
              <HeartPulse className="w-3.5 h-3.5 text-emerald-400" /> HR
            </span>
            <span className={liveBpm !== null ? 'text-emerald-300' : 'text-zinc-500'}>
              {liveBpm !== null ? 'LIVE' : latestWithHr ? 'SYNCED' : 'NONE'}
            </span>
          </div>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {liveBpm ?? latestWithHr?.restingHr ?? '--'}
            <span className="text-xs font-sans text-zinc-500 ml-1">bpm</span>
          </p>
        </div>

        <div className={`rounded-2xl p-4 border transition-colors ${cardRing('steps')}`}>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase">
            <span className="text-zinc-400 flex items-center gap-1">
              <Footprints className="w-3.5 h-3.5 text-emerald-400" /> Steps
            </span>
            <span className="text-zinc-500">{latestWithSteps ? 'SYNCED' : 'NONE'}</span>
          </div>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {latestWithSteps?.steps !== undefined ? latestWithSteps.steps.toLocaleString() : '--'}
          </p>
        </div>

        <div className={`rounded-2xl p-4 border transition-colors ${cardRing('sleep')}`}>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase">
            <span className="text-zinc-400 flex items-center gap-1">
              <Moon className="w-3.5 h-3.5 text-emerald-400" /> Sleep
            </span>
            <span className="text-zinc-500">{latestWithSleep ? 'SYNCED' : 'NONE'}</span>
          </div>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {latestWithSleep?.sleepHours ?? '--'}
            <span className="text-xs font-sans text-zinc-500 ml-1">h</span>
          </p>
        </div>

        <div className={`rounded-2xl p-4 border transition-colors ${cardRing('recovery')}`}>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase">
            <span className="text-zinc-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-emerald-400" /> Active
            </span>
            <span className="text-zinc-500">{latestWithCals ? 'SYNCED' : 'NONE'}</span>
          </div>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {latestWithCals?.caloriesBurned ?? '--'}
            <span className="text-xs font-sans text-zinc-500 ml-1">kcal</span>
          </p>
        </div>

        <div className="rounded-2xl p-4 border border-emerald-500/15 bg-black/40">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase">
            <span className="text-zinc-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400" /> Train
            </span>
            <span className="text-zinc-500">TODAY</span>
          </div>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {todayWorkoutMin || '--'}
            <span className="text-xs font-sans text-zinc-500 ml-1">min</span>
          </p>
        </div>

        <div className="rounded-2xl p-4 border border-emerald-500/15 bg-black/40">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase">
            <span className="text-zinc-400 flex items-center gap-1">
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" /> Battery
            </span>
            <span className={batteryPct !== null ? 'text-emerald-300' : 'text-zinc-500'}>
              {batteryPct !== null ? 'LIVE' : 'N/A'}
            </span>
          </div>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {batteryPct !== null ? `${batteryPct}%` : '--'}
          </p>
        </div>
      </div>

      {/* Honest Browser & Protocol Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
        <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
        <span>
          ONE PIECE never generates fake health readings or claims pairing succeeded without an authorized device. Web Bluetooth reads standard GATT services (<strong>0x180D, 0x180F, 0x180A</strong>) where supported; proprietary watch brands and background Android Health Connect sync use the native Kotlin companion app or CSV/JSON import.
        </span>
      </div>

      {/* Main Connect Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'ble', label: 'BLE & Smartwatches', icon: Bluetooth },
            { id: 'qr', label: 'QR Phone & Wi-Fi Sync', icon: QrCode },
            { id: 'health', label: 'Health Connect & Import', icon: Upload },
            { id: 'android', label: 'Android Companion (Kotlin)', icon: Code2 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer border transition-colors ${
                activeTab === t.id
                  ? 'bg-emerald-500 text-black border-emerald-400 font-semibold'
                  : 'bg-black/45 text-zinc-300 border-emerald-500/15 hover:border-emerald-500/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* === TAB 1: BLE & SMARTWATCH ADAPTERS === */}
      {activeTab === 'ble' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Standard Web Bluetooth GATT Control Card */}
          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bluetooth className="w-5 h-5 text-emerald-400" />
                <h2 className="font-display text-lg font-semibold text-white">Direct Web Bluetooth GATT</h2>
              </div>
              <span className="text-[11px] font-mono text-emerald-300">
                {bleConnected ? 'CONNECTED' : 'IDLE'}
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Discovers and connects Bluetooth Low Energy wearables exposing standard Bluetooth SIG services:
              <span className="block font-mono text-emerald-300/90 mt-1">
                0x180D Heart Rate · 0x180F Battery · 0x180A Device Info
              </span>
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void scanAndPairBle('universal_ble', true)}
                disabled={!bleSupported || bleScanning}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-45 cursor-pointer"
              >
                {bleScanning
                  ? 'Scanning...'
                  : bleSupported
                  ? 'Scan ALL Nearby Watches'
                  : 'Web Bluetooth Unsupported'}
              </button>
              <button
                type="button"
                onClick={() => void scanAndPairBle()}
                disabled={!bleSupported || bleScanning}
                className="px-3.5 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs font-medium hover:bg-emerald-500/20 disabled:opacity-45 cursor-pointer"
              >
                HR Only (0x180D)
              </button>
              {bleConnected && (
                <button
                  type="button"
                  onClick={() => void disconnectBle()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-700 text-xs text-zinc-200 hover:border-red-400/50 hover:text-red-300 cursor-pointer"
                >
                  <Unplug className="w-3.5 h-3.5" /> Disconnect
                </button>
              )}
              {liveBpm !== null && (
                <button
                  type="button"
                  onClick={() => void saveCurrentBpm()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-xs font-medium cursor-pointer"
                >
                  <HeartPulse className="w-3.5 h-3.5" /> Save {liveBpm} bpm
                </button>
              )}
            </div>

            {(bleDeviceName || bleManufacturer || bleModel || lastBleSyncIso) && (
              <div className="rounded-xl bg-black/45 border border-emerald-500/15 p-3 space-y-1 text-xs">
                <p className="text-zinc-200 font-medium">{bleDeviceName || 'Unknown Device'}</p>
                {bleManufacturer && <p className="text-zinc-400">Manufacturer: {bleManufacturer}</p>}
                {bleModel && <p className="text-zinc-400">Model: {bleModel}</p>}
                {batteryPct !== null && <p className="text-emerald-300">Battery: {batteryPct}%</p>}
                {lastBleSyncIso && (
                  <p className="text-zinc-500">Last reading: {new Date(lastBleSyncIso).toLocaleTimeString()}</p>
                )}
              </div>
            )}

            {bleStatus && <p className="text-xs text-zinc-300 leading-relaxed">{bleStatus}</p>}

            {(blePolicyBlocked || isInIframe) && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-2.5 text-xs text-amber-100">
                <p className="font-semibold text-amber-200">
                  {blePolicyBlocked
                    ? 'Bluetooth Blocked by Embedded Preview Frame'
                    : 'Preview Frame Detected'}
                </p>
                <p className="leading-relaxed text-amber-100/90">
                  Embedded preview windows cannot grant Web Bluetooth access. Open ONE PIECE directly in Chrome or Edge (Android or Desktop) to pair real BLE watches and approve browser Bluetooth permissions.
                </p>
                <div className="flex flex-wrap gap-2">
                  {standaloneUrl && (
                    <>
                      <a
                        href={standaloneUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-black font-semibold text-xs hover:bg-emerald-400"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Standalone Tab
                      </a>
                      <a
                        href={`microsoft-edge:${standaloneUrl}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/25 text-white font-semibold text-xs hover:bg-white/20 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open in Microsoft Edge
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!standaloneUrl) return;
                      void navigator.clipboard
                        .writeText(standaloneUrl)
                        .then(() => {
                          setCopiedUrl(true);
                          window.setTimeout(() => setCopiedUrl(false), 1800);
                          showToast('Standalone app URL copied — paste into Chrome/Edge.');
                        })
                        .catch(() => showToast('Could not copy URL automatically.'));
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/40 text-amber-100 text-xs hover:bg-amber-500/15 cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUrl ? 'Copied URL' : 'Copy App URL'}
                  </button>
                </div>
                <p className="text-[11px] text-amber-200/80">
                  Tip: You can also use <strong>QR Phone &amp; Wi-Fi Sync</strong> or <strong>Health Connect &amp; Import</strong> right inside this preview window.
                </p>
              </div>
            )}
          </div>

          {/* Brand-Specific Smartwatch Adapters (ALL 28 Brands) */}
          <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Watch className="w-5 h-5 text-emerald-400" />
                <h2 className="font-display text-lg font-semibold text-white">
                  All Smartwatch Brands ({filteredAdapters.length} / {SMARTWATCH_ADAPTERS.length})
                </h2>
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  placeholder="Search any brand..."
                  className="w-full rounded-lg bg-black/55 border border-emerald-500/20 pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {WATCH_BRAND_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setBrandGroup(g.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                    brandGroup === g.id
                      ? 'bg-emerald-500 text-black border-emerald-400 font-semibold'
                      : 'bg-black/40 border-zinc-800 text-zinc-400 hover:border-emerald-500/40'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
              {filteredAdapters.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedBrand(a.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] border cursor-pointer ${
                    selectedBrand === a.id
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold'
                      : 'bg-black/40 border-zinc-800 text-zinc-400 hover:border-emerald-500/40'
                  }`}
                >
                  {a.brand}
                </button>
              ))}
              {filteredAdapters.length === 0 && (
                <p className="text-xs text-zinc-500 py-2">
                  No brand matched "{brandSearch}". Use <strong>Scan ALL Nearby Watches</strong> to pair any BLE model directly.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-black/45 border border-emerald-500/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">{activeAdapter.brand}</h3>
                  <p className="text-xs text-emerald-300">{activeAdapter.companionApp}</p>
                </div>
                <span className="text-[10px] font-mono uppercase text-zinc-400 border border-zinc-700 px-2 py-1 rounded">
                  {activeAdapter.supportTier.replace(/_/g, ' ')}
                </span>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed">{activeAdapter.capabilityNote}</p>

              <ol className="space-y-1 text-xs text-zinc-400 list-decimal list-inside leading-relaxed">
                {activeAdapter.setupSteps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={!bleSupported || bleScanning}
                  onClick={() => void scanAndPairBle(activeAdapter.id, activeAdapter.id === 'universal_ble')}
                  className="px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-medium hover:bg-emerald-500/25 disabled:opacity-45 cursor-pointer"
                >
                  {activeAdapter.id === 'universal_ble'
                    ? 'Scan ALL Nearby BLE Watches'
                    : `Try BLE Scan (${activeAdapter.brand.split(' ')[0]})`}
                </button>
                {activeAdapter.healthConnectSupported && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('qr')}
                    className="px-3.5 py-2 rounded-lg border border-zinc-700 text-zinc-200 text-xs hover:border-emerald-400 cursor-pointer"
                  >
                    Open QR Health Connect Bridge
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === TAB 2: SECURE QR PHONE PAIRING & WI-FI SYNC === */}
      {activeTab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
            <div className="flex items-center gap-2">
              <Wifi className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-lg font-semibold text-white">QR Phone Pairing</h2>
            </div>

            {qrDataUrl && pairStatus?.status === 'pending' ? (
              <div className="space-y-2">
                <img
                  src={qrDataUrl}
                  alt="ONE PIECE Android pairing QR code"
                  className="w-56 h-56 rounded-xl border border-emerald-500/40 p-2 bg-[#050809]"
                />
                <p className="text-xs font-mono text-emerald-300 tabular-nums">
                  Expires in {Math.floor(pairCountdownSec / 60)}:{String(pairCountdownSec % 60).padStart(2, '0')}
                </p>
              </div>
            ) : (
              <div className="w-56 h-56 rounded-xl border border-dashed border-emerald-500/30 bg-black/50 flex flex-col items-center justify-center p-4 space-y-2">
                <QrCode className="w-10 h-10 text-emerald-500/60" />
                <p className="text-xs text-zinc-400">
                  {pairStatus?.status === 'approved'
                    ? `Linked to ${pairStatus.deviceName}`
                    : 'Generate a secure 5-minute pairing token'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => void generateQrCode()}
                disabled={qrLoading}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                {qrLoading ? 'Generating...' : qrDataUrl ? 'Regenerate QR' : 'Generate Pairing QR'}
              </button>
              {pairStatus?.status === 'approved' && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleSyncPhoneNow()}
                    disabled={syncingPhone}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 text-emerald-200 text-xs font-medium cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingPhone ? 'animate-spin' : ''}`} />
                    Sync Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRevokePair()}
                    className="px-3.5 py-2.5 rounded-xl border border-zinc-700 text-xs text-red-300 hover:border-red-400 cursor-pointer"
                  >
                    Revoke
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">Secure HTTPS Pairing Flow</h3>
            <ol className="space-y-2 text-xs text-zinc-300 list-decimal list-inside leading-relaxed">
              <li>Desktop generates a 24-byte cryptographic token stored as a SHA-256 hash (5-minute expiry).</li>
              <li>Scan the QR code with your Android phone camera or the ONE PIECE Kotlin companion app.</li>
              <li>Review and tap <strong>Approve Pairing</strong> on your phone to establish an authorized link.</li>
              <li>Your companion app receives a scoped <code className="font-mono text-emerald-300">syncKey</code> to push Health Connect metrics via HTTPS.</li>
              <li>Click <strong>Sync Now</strong> above to pull authorized records into Firestore Body Intelligence.</li>
            </ol>

            {pairSession && (
              <div className="rounded-xl bg-black/50 border border-emerald-500/15 p-3.5 space-y-1 text-xs">
                <p className="text-zinc-400">
                  Session ID: <code className="font-mono text-zinc-200">{pairSession.sessionId}</code>
                </p>
                <p className="text-zinc-400">
                  Status:{' '}
                  <span className={pairStatus?.status === 'approved' ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                    {pairStatus?.status?.toUpperCase() || 'PENDING'}
                  </span>
                </p>
                {pairStatus?.lastSyncAt && (
                  <p className="text-zinc-500">
                    Last sync: {new Date(pairStatus.lastSyncAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            <p className="text-[11px] text-zinc-500 leading-relaxed flex items-start gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              No local LAN scanning or exposed secrets. Note: temporary pairing sessions are held in server memory and reset if the server restarts.
            </p>
          </div>
        </div>
      )}

      {/* === TAB 3: HEALTH CONNECT & FILE IMPORT === */}
      {activeTab === 'health' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-lg font-semibold text-white">Android Health Connect Permissions</h2>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              The ONE PIECE native Android companion requests only explicit read permissions you approve inside Health Connect:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {HEALTH_CONNECT_PERMISSIONS.map((perm) => (
                <div
                  key={perm.key}
                  className="rounded-xl bg-black/45 border border-emerald-500/15 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="text-zinc-200 font-medium">{perm.label}</span>
                  <span className="font-mono text-[10px] text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {perm.scope.replace('READ_', '')}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              Data source transparency: imported records are tagged as <code className="font-mono text-zinc-300">wearable_import</code> in Body Intelligence.
            </p>
          </div>

          <div className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-lg font-semibold text-white">Import Wearable Export (CSV / JSON)</h2>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Upload real exported metrics from Samsung Health, Zepp, Mi Fitness, NoiseFit, boAt Crest, Apple Health, or Health Connect exports.
              <br />
              CSV columns: <code className="font-mono text-emerald-300">date,steps,restingHr,sleepHours,caloriesBurned</code>
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              className="hidden"
              onChange={(e) => void handleImportFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
            >
              Choose JSON or CSV Export
            </button>
            {importStatus && <p className="text-xs text-emerald-300">{importStatus}</p>}
          </div>
        </div>
      )}

      {/* === TAB 4: ANDROID COMPANION APP (KOTLIN BLUEPRINT) === */}
      {activeTab === 'android' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Native Android Companion Blueprint (Kotlin)</h2>
              <p className="text-xs text-zinc-400">
                Production starter files for Android Studio to unlock full Health Connect + background BLE sync against this server.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void copyCode(currentCodeObj.filename, currentCodeObj.code)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 text-emerald-200 text-xs font-medium cursor-pointer"
            >
              {copiedFile === currentCodeObj.filename ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedFile === currentCodeObj.filename ? 'Copied' : 'Copy File'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ANDROID_COMPANION_FILES.map((f) => (
              <button
                key={f.filename}
                type="button"
                onClick={() => setActiveCodeFile(f.filename)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                  activeCodeFile === f.filename
                    ? 'bg-emerald-500 text-black border-emerald-400 font-semibold'
                    : 'bg-black/45 border-zinc-800 text-zinc-300 hover:border-emerald-500/40'
                }`}
              >
                {f.filename}
              </button>
            ))}
          </div>

          <p className="text-xs text-zinc-400">{currentCodeObj.description}</p>
          <pre className="rounded-xl bg-[#040708] border border-emerald-500/20 p-4 overflow-x-auto text-[11px] leading-relaxed font-mono text-emerald-100 max-h-[420px]">
            <code>{currentCodeObj.code}</code>
          </pre>
        </div>
      )}

      {/* Connection & Sync History Log */}
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">Connection & Sync History ({devices.length})</h2>
        {devices.length === 0 ? (
          <p className="text-xs text-zinc-400">
            No wearable sources connected yet. Pair a Bluetooth watch, link your Android phone via QR code, or import an export file above.
          </p>
        ) : (
          <div className="divide-y divide-emerald-500/10">
            {devices.map((d) => (
              <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-white">{d.label}</p>
                  <p className="text-xs text-zinc-400">
                    Status: <span className={d.status === 'connected' ? 'text-emerald-300' : 'text-zinc-400'}>{d.status}</span>
                    {d.lastSyncAt ? ` · Last sync: ${new Date(d.lastSyncAt).toLocaleString()}` : ''}
                  </p>
                  {d.lastSummary && <p className="text-xs text-zinc-500">{d.lastSummary}</p>}
                </div>
                {d.id && (
                  <button
                    onClick={() => void removeDeviceState(d.id!)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 text-xs text-zinc-300 hover:border-red-400/50 hover:text-red-300 cursor-pointer"
                  >
                    <Unplug className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
