#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// ==== WiFi & MQTT CONFIGURE THESE ====
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Using public HiveMQ broker with unique topic prefix ev/koush/...
const char* mqtt_server = "broker.hivemq.com";
const int   mqtt_port   = 1883;
const char* mqtt_client_id = "esp32-battery-1";

// Match battery row in MySQL
const int batteryId = 1;
const float ratedCapacityAh = 50.0f;
const float R0 = 0.04f;
const float dtSeconds = 1.0f;

WiFiClient espClient;
PubSubClient client(espClient);

float qUsedAh = 0.0f;
float lastCurrentA = 0.0f;
float lastVoltageV = 3.9f;
unsigned long lastMillis = 0;

enum SimMode { NORMAL, FAST };
SimMode simMode = NORMAL;

void setupWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(" connected");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  // Optional: parse control messages to change simMode
  // Example payload: {"mode":"fast"}
  StaticJsonDocument<64> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) return;
  const char* mode = doc["mode"];
  if (mode) {
    if (strcmp(mode, "fast") == 0) simMode = FAST;
    else simMode = NORMAL;
  }
}

void reconnectMqtt() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    if (client.connect(mqtt_client_id)) {
      Serial.println("connected");
      // Subscribe to control topic if you want remote mode switching
      String ctrlTopic = "ev/koush/batteries/" + String(batteryId) + "/control";
      client.subscribe(ctrlTopic.c_str());
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 2 seconds");
      delay(2000);
    }
  }
}

void generateAndSendTelemetry() {
  // Simulated current profile
  float currentA = (random(0, 10) / 10.0f);
  if (simMode == FAST) {
    currentA *= 3.0f;
  }

  // Coulomb counting
  qUsedAh += currentA * dtSeconds / 3600.0f;
  if (qUsedAh > ratedCapacityAh) qUsedAh = ratedCapacityAh;
  float qAvail = ratedCapacityAh - qUsedAh;
  float sohQ = (qAvail / ratedCapacityAh) * 100.0f;

  // Simulated voltage and temperature
  float soc = qAvail / ratedCapacityAh;
  float voltageV = 3.0f + soc * 1.2f + random(-5, 6) / 100.0f;
  float temperatureC = 28.0f + (simMode == FAST ? 10.0f : 5.0f) * currentA + random(-3, 4);

  // Internal resistance
  float deltaV = voltageV - lastVoltageV;
  float deltaI = currentA - lastCurrentA;
  float Rint = R0;
  if (fabs(deltaI) > 0.05f) {
    Rint = fabs(deltaV / deltaI);
  } else {
    static float extraR = 0.0f;
    extraR += (simMode == FAST ? 0.0002f : 0.00005f);
    Rint = R0 + extraR;
  }

  float sohR = (R0 / Rint) * 100.0f;
  if (sohR > 100.0f) sohR = 100.0f;

  // Temperature factor
  float sohT = 100.0f;
  if (temperatureC > 35.0f) {
    sohT = 100.0f - 1.0f * (temperatureC - 35.0f);
  } else if (temperatureC < 20.0f) {
    sohT = 100.0f - 1.0f * (20.0f - temperatureC);
  }
  if (sohT < 0.0f) sohT = 0.0f;

  // Fusion
  float soh = 0.5f * sohQ + 0.3f * sohR + 0.2f * sohT;
  if (soh < 0.0f) soh = 0.0f;
  if (soh > 100.0f) soh = 100.0f;

  StaticJsonDocument<256> doc;
  doc["batteryId"] = batteryId;
  doc["voltage"] = voltageV;
  doc["current"] = currentA;
  doc["temperature"] = temperatureC;
  doc["soh"] = soh;
  doc["internalResistance"] = Rint;
  doc["timestamp"] = millis();
  doc["mode"] = (simMode == FAST ? "fast" : "normal");

  char buffer[256];
  size_t n = serializeJson(doc, buffer);

  String topic = "ev/koush/batteries/" + String(batteryId) + "/telemetry";
  client.publish(topic.c_str(), buffer, n);

  lastCurrentA = currentA;
  lastVoltageV = voltageV;

  Serial.print("Sent telemetry SoH=");
  Serial.print(soh);
  Serial.print(" V=");
  Serial.print(voltageV);
  Serial.print(" T=");
  Serial.println(temperatureC);
}

void setup() {
  Serial.begin(115200);
  delay(200);
  setupWiFi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(mqttCallback);
  lastMillis = millis();
}

void loop() {
  if (!client.connected()) {
    reconnectMqtt();
  }
  client.loop();

  unsigned long now = millis();
  if (now - lastMillis >= (unsigned long)(dtSeconds * 1000)) {
    lastMillis = now;
    generateAndSendTelemetry();
  }
}

