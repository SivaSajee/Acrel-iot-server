# Acrel AWT100 IoT Server

A full-stack IoT platform for collecting, storing, and visualizing energy data from **Acrel AWT100 series** MQTT gateways.

## Architecture

```
[AWT100 Gateway] ──MQTT──► [Mosquitto :1883]
                                  │
                    ┌─────────────┘
                    │ Node.js Backend (port 3001)
                    │  • MQTT subscriber
                    │  • Hex payload parser (Modbus registers)
                    │  • MongoDB time-series archival
                    │  • Express REST API
                    └─────────────────────────────────────────
                    React Dashboard (port 5173)
                     • Live SVG gauges (3-phase V, A)
                     • Historical trend charts
                     • Threshold alerts
```

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 18 | https://nodejs.org |
| MongoDB | ≥ 7 | https://www.mongodb.com/try/download/community |
| Mosquitto | ≥ 2 | https://mosquitto.org/download/ |
| PM2 | latest | `npm i -g pm2` |

## Quick Start

### 1. Start Mosquitto

```bash
# Windows (after installing Mosquitto):
mosquitto -c broker/mosquitto.conf -v

# Linux/WSL:
mosquitto -c broker/mosquitto.conf -d
```

### 2. Start MongoDB

```bash
# Windows:
mongod --dbpath C:\data\db

# Linux:
sudo systemctl start mongod
```

### 3. Configure & Start the Backend

```bash
cd server
npm install

# Copy environment file and edit if needed
copy .env.example .env

# Development (with auto-reload):
npm run dev

# Production (PM2):
pm2 start ecosystem.config.js
pm2 save
pm2 startup    # Enable auto-start on reboot
```

### 4. Start the Dashboard

```bash
cd dashboard
npm install
npm run dev

# Open: http://localhost:5173
```

## AWT100 Gateway Configuration

Configure the AWT100 via Acrel's setup utility (serial or web UI):

| Setting | Value |
|---|---|
| Upload Protocol | MQTT |
| Broker IP | `<your-server-IP>` |
| Broker Port | `1883` |
| Topic | `acrel/{your-gateway-id}/data` |
| Upload Interval | 5–30 seconds |

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Server health check |
| GET | `/api/devices` | List all gateways |
| PATCH | `/api/devices/:id` | Update gateway label/location |
| GET | `/api/readings/latest?gatewayId=` | Latest reading |
| GET | `/api/readings?gatewayId=&from=&to=&limit=` | Historical readings |
| GET | `/api/readings/stats?gatewayId=&from=&to=` | Aggregated stats |

## Simulating Data (for testing without hardware)

```bash
# Publish a test hex payload to the broker:
mosquitto_pub -t "acrel/GW001/data" -m "{\"gwId\":\"GW001\",\"devId\":\"DEV01\",\"ts\":$(date +%s),\"data\":\"08980896089A006400640064001600160016004203E803E803E803E8138800001D4C\"}"
```

## Running Tests

```bash
cd server
npm test
```

## PM2 Commands

```bash
pm2 status                    # Show process status
pm2 logs acrel-iot-server     # Stream logs
pm2 restart acrel-iot-server  # Restart
pm2 stop acrel-iot-server     # Stop
```

## Project Structure

```
acrel-server/
├── broker/
│   └── mosquitto.conf
├── server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── mqtt/
│   │   │   ├── client.js      ← MQTT subscriber
│   │   │   └── parser.js      ← Hex → registers decoder
│   │   ├── models/
│   │   │   ├── Reading.js     ← Time-series schema
│   │   │   └── Device.js      ← Gateway registry
│   │   ├── routes/
│   │   │   ├── readings.js
│   │   │   └── devices.js
│   │   ├── services/archiver.js
│   │   ├── utils/logger.js
│   │   └── index.js           ← Entry point
│   ├── ecosystem.config.js    ← PM2 config
│   └── .env.example
└── dashboard/
    └── src/
        ├── components/        ← LiveGauge, TrendChart, StatCard, etc.
        ├── pages/             ← Dashboard, History
        └── api/client.js      ← Axios wrapper
```
