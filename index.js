const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"]
  }
});

app.use(express.json());

const PORT = process.env.PORT || 5000;
const devices = new Map();

// CORS Fix for Fetch
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  next();
});

app.get('/', (req, res) => res.send('MAXxxRAT Running'));

io.on('connection', (socket) => {
  console.log('Client connected');

  socket.on('register_device', (data) => {
    const id = data.device_id || uuidv4();
    devices.set(id, { ...data, id, socket_id: socket.id, last_seen: moment().format() });
    io.emit('devices_update', Array.from(devices.values()));
  });

  socket.on('heartbeat', (data) => {
    if (devices.has(data.device_id)) {
      devices.get(data.device_id).last_seen = moment().format();
    }
  });
});

app.post('/sendCommand', (req, res) => {
  const { device_id, command, args = {} } = req.body;
  console.log(`Command: ${command} for ${device_id}`);

  if (!devices.has(device_id)) return res.json({status: 'error'});

  const cmdId = uuidv4();
  const cmd = { id: cmdId, device_id, command, args };

  const dev = devices.get(device_id);
  if (dev.socket_id) {
    io.to(dev.socket_id).emit('new_command', cmd);
  }

  res.json({status: 'success'});
});

server.listen(PORT, () => console.log(`Server running on ${PORT}`));
