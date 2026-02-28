import dotenv from 'dotenv';
dotenv.config();

export const config = {
  mysql: {
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'ev_bms'
  },
  mqtt: {
    brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://broker.hivemq.com:1883',
    username: process.env.MQTT_USERNAME || undefined,
    password: process.env.MQTT_PASSWORD || undefined,
    // unique prefix to avoid collisions on public broker
    topics: 'ev/koush/batteries/+/telemetry'
  },
  httpPort: Number(process.env.HTTP_PORT || 3000),
  alertThresholds: {
    sohLow: 80,
    tempHigh: 45
  }
};

