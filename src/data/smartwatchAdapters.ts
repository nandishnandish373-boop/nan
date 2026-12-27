export type WatchBrandGroup = 'all' | 'flagship' | 'sports' | 'india_value' | 'rings_straps';

export type WatchBrandId =
  | 'universal_ble'
  | 'apple'
  | 'samsung'
  | 'pixel'
  | 'oneplus'
  | 'oppo'
  | 'fossil'
  | 'garmin'
  | 'fitbit'
  | 'polar'
  | 'suunto'
  | 'coros'
  | 'whoop'
  | 'amazfit'
  | 'huawei'
  | 'honor'
  | 'xiaomi'
  | 'redmi'
  | 'realme'
  | 'noise'
  | 'boat'
  | 'fire_boltt'
  | 'fastrack'
  | 'titan'
  | 'withings'
  | 'oura'
  | 'ultrahuman'
  | 'wahoo_coospo';

export interface SmartwatchAdapterSpec {
  id: WatchBrandId;
  brand: string;
  group: Exclude<WatchBrandGroup, 'all'>;
  companionApp: string;
  supportTier: 'standard_ble' | 'health_connect_bridge' | 'hybrid' | 'ios_healthkit' | 'file_export_bridge';
  bleServices: ('0x180D' | '0x180F' | '0x180A')[];
  healthConnectSupported: boolean;
  namePrefixes: string[];
  capabilityNote: string;
  setupSteps: string[];
}

export const WATCH_BRAND_GROUPS: { id: WatchBrandGroup; label: string }[] = [
  { id: 'all', label: 'All Brands' },
  { id: 'flagship', label: 'Flagship & Wear OS' },
  { id: 'sports', label: 'Sports & Pro' },
  { id: 'india_value', label: 'India & Value' },
  { id: 'rings_straps', label: 'Rings & Straps' },
];

export const SMARTWATCH_ADAPTERS: SmartwatchAdapterSpec[] = [
  {
    id: 'universal_ble',
    brand: 'All / Any BLE Smartwatch',
    group: 'sports',
    companionApp: 'Universal Web Bluetooth GATT Scanner',
    supportTier: 'standard_ble',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: [],
    capabilityNote:
      'Scans all nearby Bluetooth Low Energy devices without brand prefix filtering. Reads standard Bluetooth SIG Heart Rate (0x180D), Battery (0x180F), and Device Information (0x180A) services whenever your watch exposes them.',
    setupSteps: [
      'Enable Bluetooth and turn on Heart Rate Broadcast / Pairing mode on your watch.',
      'Open ONE PIECE CONNECT in a standalone Chrome or Edge tab (outside preview iframe).',
      'Click "Scan ALL Nearby Devices" and pick your watch from the browser list.',
    ],
  },
  // === FLAGSHIP & WEAR OS ===
  {
    id: 'samsung',
    brand: 'Samsung Galaxy Watch',
    group: 'flagship',
    companionApp: 'Samsung Health → Health Connect',
    supportTier: 'hybrid',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Galaxy Watch', 'Samsung'],
    capabilityNote:
      'Wear OS Galaxy Watches sync full metrics (steps, HR, sleep stages, workouts, calories) into Android Health Connect via Samsung Health. Standard browser BLE works when HR broadcast is supported.',
    setupSteps: [
      'Open Samsung Health → Settings → Health Connect and allow read/write permissions.',
      'Pair your Android phone with ONE PIECE via QR Code using the Kotlin companion app.',
      'Optionally use Universal BLE Scan if broadcasting live workout heart rate.',
    ],
  },
  {
    id: 'apple',
    brand: 'Apple Watch',
    group: 'flagship',
    companionApp: 'Apple Health (HealthKit)',
    supportTier: 'ios_healthkit',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: false,
    namePrefixes: ['Apple Watch'],
    capabilityNote:
      'Apple HealthKit is strictly restricted to native iOS apps and Safari does not support Web Bluetooth. Export your Apple Health CSV/JSON summary to import steps, HR, sleep, and workouts today.',
    setupSteps: [
      'Open Apple Health → Profile → Export All Health Data (or use a CSV/JSON shortcut exporter).',
      'Upload the exported JSON/CSV under Health Connect & Import tab.',
      'A native iOS HealthKit companion app is required for automated background sync.',
    ],
  },
  {
    id: 'pixel',
    brand: 'Google Pixel Watch',
    group: 'flagship',
    companionApp: 'Fitbit → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Pixel Watch', 'Google'],
    capabilityNote:
      'Pixel Watch syncs steps, heart rate, sleep, and exercise sessions directly into Android Health Connect through the Fitbit app.',
    setupSteps: [
      'Open Fitbit app → Settings → Health Connect and grant permissions.',
      'Link your Android phone via the ONE PIECE QR pairing bridge.',
    ],
  },
  {
    id: 'oneplus',
    brand: 'OnePlus Watch',
    group: 'flagship',
    companionApp: 'OHealth → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['OnePlus', 'OPW'],
    capabilityNote:
      'OnePlus Watch models (Wear OS and RTOS) sync full health records via OHealth into Android Health Connect.',
    setupSteps: [
      'Open OHealth → Profile → Connected Apps → Health Connect.',
      'Pair your Android phone via QR code or import OHealth exported logs.',
    ],
  },
  {
    id: 'oppo',
    brand: 'OPPO Watch',
    group: 'flagship',
    companionApp: 'OHealth / HeyTap Health → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['OPPO'],
    capabilityNote:
      'OPPO Watch devices sync through OHealth or HeyTap Health with Android Health Connect bridging depending on region/model.',
    setupSteps: [
      'Link OHealth / HeyTap Health to Health Connect in Android settings.',
      'Use QR companion sync or CSV/JSON import for Body Intelligence.',
    ],
  },
  {
    id: 'fossil',
    brand: 'Fossil / Skagen / Mobvoi TicWatch',
    group: 'flagship',
    companionApp: 'Wear OS / Google Fit → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Fossil', 'Skagen', 'TicWatch'],
    capabilityNote:
      'Wear OS watches sync cleanly into Android Health Connect via Google Fit, Mobvoi Health, or Fossil Smartwatches.',
    setupSteps: [
      'Connect Google Fit / vendor app to Android Health Connect.',
      'Pair your phone via QR Code to pull authorized records.',
    ],
  },
  {
    id: 'huawei',
    brand: 'Huawei Watch / Band',
    group: 'flagship',
    companionApp: 'Huawei Health → Export / Health Sync',
    supportTier: 'file_export_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: false,
    namePrefixes: ['HUAWEI', 'Watch GT'],
    capabilityNote:
      'Huawei Health uses proprietary protocols and restricted APIs on non-Huawei Android phones. Use Huawei Health data export or an authorized Health Connect sync bridge app.',
    setupSteps: [
      'Sync watch in Huawei Health.',
      'Export CSV/JSON summary or bridge via an authorized Health Sync tool into Health Connect.',
      'Try Universal BLE Scan only if your model enables HR broadcast mode.',
    ],
  },
  {
    id: 'honor',
    brand: 'Honor Watch / Band',
    group: 'flagship',
    companionApp: 'Honor Health → Export / Bridge',
    supportTier: 'file_export_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: false,
    namePrefixes: ['HONOR'],
    capabilityNote:
      'Honor wearables use Honor Health proprietary sync. Upload exported records or bridge via Health Connect where your firmware allows.',
    setupSteps: [
      'Keep your watch synced in Honor Health.',
      'Import CSV/JSON health records directly inside ONE PIECE CONNECT.',
    ],
  },

  // === SPORTS & PERFORMANCE ===
  {
    id: 'garmin',
    brand: 'Garmin',
    group: 'sports',
    companionApp: 'Garmin Connect + BLE HR Broadcast',
    supportTier: 'hybrid',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Garmin', 'Forerunner', 'Fenix', 'Venu', 'Vivoactive', 'Instinct'],
    capabilityNote:
      'Most Garmin watches natively support standard BLE Heart Rate Broadcast (0x180D) directly in Chrome/Edge! Full daily history syncs via Garmin Connect CSV/JSON or Health Connect.',
    setupSteps: [
      'On Garmin watch: Settings → Sensors → Wrist Heart Rate → Broadcast Heart Rate.',
      'Click "Scan BLE" in a standalone Chrome/Edge tab for instant live BPM.',
      'Export Garmin Connect CSV/JSON for steps, sleep, and training history.',
    ],
  },
  {
    id: 'fitbit',
    brand: 'Fitbit',
    group: 'sports',
    companionApp: 'Fitbit App → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Fitbit', 'Charge', 'Versa', 'Sense', 'Inspire'],
    capabilityNote:
      'Fitbit trackers and watches sync seamlessly to Android Health Connect. Automated Fitbit Web API OAuth sync requires developer client credentials on the backend.',
    setupSteps: [
      'Open Fitbit → Settings → Health Connect and allow read access.',
      'Use QR phone pairing or upload your Fitbit export CSV/JSON.',
    ],
  },
  {
    id: 'polar',
    brand: 'Polar',
    group: 'sports',
    companionApp: 'Polar Flow + Direct BLE (0x180D)',
    supportTier: 'standard_ble',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Polar'],
    capabilityNote:
      'Polar watches and H10/Verity Sense sensors are gold-standard for Web Bluetooth 0x180D Heart Rate + 0x180F Battery streaming directly in Chrome/Edge.',
    setupSteps: [
      'Enable "HR Sensor Mode" or Bluetooth broadcasting on your Polar device.',
      'Click "Scan BLE" to stream live heart rate and read battery level.',
    ],
  },
  {
    id: 'suunto',
    brand: 'Suunto',
    group: 'sports',
    companionApp: 'Suunto App → Health Connect',
    supportTier: 'hybrid',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Suunto'],
    capabilityNote:
      'Suunto sports watches sync workouts, sleep, and recovery metrics via Suunto App to Android Health Connect or export files.',
    setupSteps: [
      'Link Suunto App with Health Connect in Android settings.',
      'Use QR pairing or upload exported workout JSON/CSV.',
    ],
  },
  {
    id: 'coros',
    brand: 'COROS',
    group: 'sports',
    companionApp: 'COROS App + BLE HR Broadcast',
    supportTier: 'hybrid',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['COROS'],
    capabilityNote:
      'COROS watches support BLE Heart Rate Broadcast for live 0x180D streaming and sync historical training metrics through COROS → Health Connect.',
    setupSteps: [
      'On watch: System → Sensors → Broadcast HR.',
      'Pair via Web Bluetooth in standalone Chrome/Edge or sync through Health Connect.',
    ],
  },
  {
    id: 'whoop',
    brand: 'WHOOP',
    group: 'sports',
    companionApp: 'WHOOP App + HR Broadcast',
    supportTier: 'hybrid',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['WHOOP'],
    capabilityNote:
      'WHOOP 4.0/5.0 supports standard BLE Heart Rate Broadcast (0x180D) when enabled inside the WHOOP app, plus Health Connect sync for sleep & recovery.',
    setupSteps: [
      'Open WHOOP app → Device Settings → enable "HR Broadcast".',
      'Scan via Web Bluetooth for live BPM or link Health Connect.',
    ],
  },
  {
    id: 'withings',
    brand: 'Withings',
    group: 'sports',
    companionApp: 'Withings App → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Withings', 'ScanWatch'],
    capabilityNote:
      'Withings ScanWatch and smart scales sync weight, body composition, sleep, and heart rate directly into Android Health Connect.',
    setupSteps: [
      'Open Withings App → Share → Health Connect.',
      'Sync via the ONE PIECE Android companion or upload CSV export.',
    ],
  },

  // === INDIA & VALUE SMARTWATCHES ===
  {
    id: 'amazfit',
    brand: 'Amazfit',
    group: 'india_value',
    companionApp: 'Zepp → Health Connect + HR Sharing',
    supportTier: 'hybrid',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Amazfit', 'Zepp'],
    capabilityNote:
      'Many Amazfit models expose standard BLE Heart Rate (0x180D) when Heart Rate Sharing is enabled in Zepp. Full history syncs via Zepp → Health Connect.',
    setupSteps: [
      'In Zepp: Profile → My Device → enable "Activity Heart Rate Sharing".',
      'Scan via Web Bluetooth for live BPM or enable Zepp → Health Connect.',
    ],
  },
  {
    id: 'xiaomi',
    brand: 'Xiaomi Watch / Smart Band',
    group: 'india_value',
    companionApp: 'Mi Fitness → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Xiaomi', 'Mi Smart', 'Mi Band'],
    capabilityNote:
      'Xiaomi watches and bands use encrypted Mi Fitness pairing. Bridge full stats via Mi Fitness → Health Connect or CSV/JSON import.',
    setupSteps: [
      'Open Mi Fitness → Profile → Connected Apps → Health Connect.',
      'Pair your phone via QR code for companion syncing.',
    ],
  },
  {
    id: 'redmi',
    brand: 'Redmi Watch / Band',
    group: 'india_value',
    companionApp: 'Mi Fitness → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Redmi'],
    capabilityNote:
      'Redmi watches use encrypted Xiaomi protocols through Mi Fitness. Use Mi Fitness → Health Connect or file import for reliable steps, HR, and sleep.',
    setupSteps: [
      'Sync watch inside Mi Fitness on Android.',
      'Enable Mi Fitness → Health Connect read permissions.',
    ],
  },
  {
    id: 'noise',
    brand: 'Noise (ColorFit / NoiseFit)',
    group: 'india_value',
    companionApp: 'NoiseFit → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Noise', 'ColorFit'],
    capabilityNote:
      'Noise watches use proprietary GATT protocols managed by NoiseFit. Standard 0x180D support varies by model; bridge via NoiseFit → Health Connect or Google Fit.',
    setupSteps: [
      'Open NoiseFit → Profile → Connected Apps → enable Health Connect / Google Fit.',
      'Try Universal BLE Scan to check if your firmware broadcasts 0x180D/0x180F.',
    ],
  },
  {
    id: 'boat',
    brand: 'boAt (Wave / Lunar / Xtend)',
    group: 'india_value',
    companionApp: 'boAt Crest / Wearables → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['boAt', 'Wave', 'Xtend', 'Lunar'],
    capabilityNote:
      'boAt smartwatches use vendor-specific protocols through boAt Crest. Proprietary characteristics are intentionally not fabricated; bridge via Health Connect or export files.',
    setupSteps: [
      'Sync inside boAt Crest / boAt Wearables.',
      'Enable Health Connect / Google Fit sync where supported by your model.',
    ],
  },
  {
    id: 'fire_boltt',
    brand: 'Fire-Boltt',
    group: 'india_value',
    companionApp: 'Da Fit / Boltt → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Fire-Boltt', 'FB', 'Ninja', 'Phoenix', 'Invincible'],
    capabilityNote:
      'Fire-Boltt watches rely on partner apps (e.g., Da Fit) over proprietary BLE channels. Only standard documented GATT services are queried directly in browser mode.',
    setupSteps: [
      'Keep your watch paired in Da Fit / Boltt app.',
      'Sync via Health Connect / Google Fit or CSV/JSON import.',
    ],
  },
  {
    id: 'fastrack',
    brand: 'Fastrack (Reflex / Limitless)',
    group: 'india_value',
    companionApp: 'Fastrack Smart World → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Fastrack', 'Reflex', 'Limitless'],
    capabilityNote:
      'Fastrack watches pair via Fastrack Smart World / Reflex World using proprietary sync. Bridge metrics through Health Connect / Google Fit or file import.',
    setupSteps: [
      'Keep synced in Fastrack Smart World.',
      'Enable Google Fit / Health Connect where supported, or import CSV/JSON.',
    ],
  },
  {
    id: 'titan',
    brand: 'Titan Smart',
    group: 'india_value',
    companionApp: 'Titan Smart World → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Titan'],
    capabilityNote:
      'Titan smartwatches use Titan Smart World over proprietary protocols. Use Health Connect / Google Fit bridging or JSON/CSV export import.',
    setupSteps: [
      'Open Titan Smart World → enable Google Fit / Health Connect integration.',
      'Pair your Android phone via QR code for companion syncing.',
    ],
  },
  {
    id: 'realme',
    brand: 'realme Watch / Band',
    group: 'india_value',
    companionApp: 'realme Link → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['realme', 'RM'],
    capabilityNote:
      'realme wearables sync via realme Link using vendor protocols. Bridge data through Google Fit / Health Connect or upload exported records.',
    setupSteps: [
      'Open realme Link → Settings → connect Google Fit / Health Connect.',
      'Import CSV/JSON exports anytime under Health Connect & Import.',
    ],
  },

  // === SMART RINGS & CHEST STRAPS ===
  {
    id: 'oura',
    brand: 'Oura Ring',
    group: 'rings_straps',
    companionApp: 'Oura App → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Oura'],
    capabilityNote:
      'Oura Ring syncs sleep stages, resting HR, steps, and recovery data into Android Health Connect (and Apple Health on iOS).',
    setupSteps: [
      'In Oura App: Settings → Data Sharing → Health Connect.',
      'Sync via the Android companion app or import exported CSV/JSON.',
    ],
  },
  {
    id: 'ultrahuman',
    brand: 'Ultrahuman Ring AIR',
    group: 'rings_straps',
    companionApp: 'Ultrahuman → Health Connect',
    supportTier: 'health_connect_bridge',
    bleServices: ['0x180F', '0x180A'],
    healthConnectSupported: true,
    namePrefixes: ['Ultrahuman', 'UH'],
    capabilityNote:
      'Ultrahuman Ring AIR syncs recovery, sleep, HR, and movement metrics via Health Connect integration on Android.',
    setupSteps: [
      'In Ultrahuman App: Profile → Connected Apps → Health Connect.',
      'Use QR phone pairing or upload exported data.',
    ],
  },
  {
    id: 'wahoo_coospo',
    brand: 'Wahoo / Coospo / Magene / Decathlon Straps',
    group: 'rings_straps',
    companionApp: 'Direct Web Bluetooth GATT (0x180D)',
    supportTier: 'standard_ble',
    bleServices: ['0x180D', '0x180F', '0x180A'],
    healthConnectSupported: false,
    namePrefixes: ['TICKR', 'Coospo', 'Magene', 'Decathlon', 'HRM'],
    capabilityNote:
      'Dedicated chest straps and optical armbands reliably implement standard Bluetooth SIG Heart Rate (0x180D) & Battery (0x180F) for instant live BPM streaming.',
    setupSteps: [
      'Moisten sensor pads and strap on to wake Bluetooth broadcasting.',
      'Open in standalone Chrome/Edge and click "Scan ALL Nearby Devices".',
    ],
  },
];
