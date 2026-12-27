export interface CompanionCodeFile {
  filename: string;
  language: string;
  description: string;
  code: string;
}

export const HEALTH_CONNECT_PERMISSIONS = [
  { key: 'StepsRecord', label: 'Steps', scope: 'READ_STEPS' },
  { key: 'HeartRateRecord', label: 'Heart Rate', scope: 'READ_HEART_RATE' },
  { key: 'SleepSessionRecord', label: 'Sleep Sessions', scope: 'READ_SLEEP' },
  { key: 'ExerciseSessionRecord', label: 'Exercise Sessions', scope: 'READ_EXERCISE' },
  { key: 'ActiveCaloriesBurnedRecord', label: 'Active Calories', scope: 'READ_ACTIVE_CALORIES_BURNED' },
  { key: 'DistanceRecord', label: 'Distance', scope: 'READ_DISTANCE' },
  { key: 'WeightRecord', label: 'Weight', scope: 'READ_WEIGHT' },
];

export const ANDROID_COMPANION_FILES: CompanionCodeFile[] = [
  {
    filename: 'build.gradle.kts',
    language: 'kotlin',
    description: 'Android Health Connect SDK, OkHttp, and WorkManager dependencies',
    code: `dependencies {
    implementation("androidx.health.connect:connect-client:1.1.0-alpha11")
    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}`,
  },
  {
    filename: 'AndroidManifest.xml',
    language: 'xml',
    description: 'BLE permissions + Health Connect read permissions',
    code: `<uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.INTERNET" />

<!-- Health Connect Read Permissions (user grants explicitly) -->
<uses-permission android:name="android.permission.health.READ_STEPS" />
<uses-permission android:name="android.permission.health.READ_HEART_RATE" />
<uses-permission android:name="android.permission.health.READ_SLEEP" />
<uses-permission android:name="android.permission.health.READ_EXERCISE" />
<uses-permission android:name="android.permission.health.READ_ACTIVE_CALORIES_BURNED" />
<uses-permission android:name="android.permission.health.READ_DISTANCE" />
<uses-permission android:name="android.permission.health.READ_WEIGHT" />`,
  },
  {
    filename: 'HealthConnectSyncManager.kt',
    language: 'kotlin',
    description: 'Reads authorized Health Connect metrics and posts JSON to /api/connect/health-connect/sync',
    code: `package com.onepiece.connect

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.*
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.temporal.ChronoUnit

class HealthConnectSyncManager(
    private val context: Context,
    private val backendBaseUrl: String,
    private val sessionId: String,
    private val syncKey: String
) {
    private val client = OkHttpClient()
    private val healthClient by lazy { HealthConnectClient.getOrCreate(context) }

    val requiredPermissions = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(DistanceRecord::class),
        HealthPermission.getReadPermission(WeightRecord::class)
    )

    suspend fun syncToday(): Int {
        val end = Instant.now()
        val start = end.minus(24, ChronoUnit.HOURS)
        val range = TimeRangeFilter.between(start, end)

        val steps = healthClient.readRecords(ReadRecordsRequest(StepsRecord::class, range))
            .records.sumOf { it.count }
        val hrSamples = healthClient.readRecords(ReadRecordsRequest(HeartRateRecord::class, range))
            .records.flatMap { it.samples }
        val avgHr = if (hrSamples.isNotEmpty()) hrSamples.map { it.beatsPerMinute }.average() else null
        val calories = healthClient.readRecords(ReadRecordsRequest(ActiveCaloriesBurnedRecord::class, range))
            .records.sumOf { it.energy.inKilocalories }
        val distanceKm = healthClient.readRecords(ReadRecordsRequest(DistanceRecord::class, range))
            .records.sumOf { it.distance.inKilometers }

        val record = JSONObject().apply {
            put("date", LocalDate.now().toString())
            put("steps", steps)
            if (avgHr != null) put("heartRate", avgHr.toInt())
            put("activeCalories", calories.toInt())
            put("distanceKm", distanceKm)
            put("source", "android_health_connect")
        }

        val payload = JSONObject().apply {
            put("sessionId", sessionId)
            put("syncKey", syncKey)
            put("records", JSONArray().put(record))
        }

        val req = Request.Builder()
            .url("$backendBaseUrl/api/connect/health-connect/sync")
            .post(payload.toString().toRequestBody("application/json".toMediaType()))
            .build()

        client.newCall(req).execute().use { resp ->
            return if (resp.isSuccessful) 1 else 0
        }
    }
}`,
  },
  {
    filename: 'BleHeartRateManager.kt',
    language: 'kotlin',
    description: 'Native Android BluetoothGatt client for standard 0x180D Heart Rate & 0x180F Battery',
    code: `package com.onepiece.connect

import android.annotation.SuppressLint
import android.bluetooth.*
import android.content.Context
import java.util.UUID

object StandardBleUuids {
    val HEART_RATE_SERVICE: UUID = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb")
    val HEART_RATE_MEASUREMENT: UUID = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb")
    val BATTERY_SERVICE: UUID = UUID.fromString("0000180f-0000-1000-8000-00805f9b34fb")
    val BATTERY_LEVEL: UUID = UUID.fromString("00002a19-0000-1000-8000-00805f9b34fb")
    val CCCD: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
}

@SuppressLint("MissingPermission")
class BleHeartRateManager(
    private val context: Context,
    private val onHeartRate: (Int) -> Unit,
    private val onBattery: (Int) -> Unit
) {
    private var gatt: BluetoothGatt? = null

    fun connect(device: BluetoothDevice) {
        gatt = device.connectGatt(context, false, object : BluetoothGattCallback() {
            override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
                if (newState == BluetoothProfile.STATE_CONNECTED) g.discoverServices()
            }
            override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
                val hrChar = g.getService(StandardBleUuids.HEART_RATE_SERVICE)
                    ?.getCharacteristic(StandardBleUuids.HEART_RATE_MEASUREMENT)
                hrChar?.let {
                    g.setCharacteristicNotification(it, true)
                    it.getDescriptor(StandardBleUuids.CCCD)?.let { d ->
                        d.value = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
                        g.writeDescriptor(d)
                    }
                }
                g.getService(StandardBleUuids.BATTERY_SERVICE)
                    ?.getCharacteristic(StandardBleUuids.BATTERY_LEVEL)
                    ?.let { g.readCharacteristic(it) }
            }
            override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic) {
                if (c.uuid == StandardBleUuids.HEART_RATE_MEASUREMENT) {
                    val format = if ((c.properties and 0x01) != 0)
                        BluetoothGattCharacteristic.FORMAT_UINT16
                    else BluetoothGattCharacteristic.FORMAT_UINT8
                    onHeartRate(c.getIntValue(format, 1))
                }
            }
            override fun onCharacteristicRead(g: BluetoothGatt, c: BluetoothGattCharacteristic, status: Int) {
                if (c.uuid == StandardBleUuids.BATTERY_LEVEL) {
                    onBattery(c.getIntValue(BluetoothGattCharacteristic.FORMAT_UINT8, 0))
                }
            }
        })
    }

    fun disconnect() {
        gatt?.disconnect()
        gatt?.close()
        gatt = null
    }
}`,
  },
];
