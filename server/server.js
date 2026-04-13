const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const sqlite3 = require('sqlite3').verbose();
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// Ensure uploads directory exists
if (!fs.existsSync('./uploads')) {
  fs.mkdirSync('./uploads');
}

// Database setup
const db = new sqlite3.Database('./linkedup.db');

// Create tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    phone TEXT UNIQUE,
    avatar TEXT,
    auth_provider TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Shows table
  db.run(`CREATE TABLE IF NOT EXISTS shows (
    id TEXT PRIMARY KEY,
    name TEXT,
    host_id TEXT,
    scheduled_time DATETIME,
    expiry_time DATETIME,
    duration INTEGER,
    is_virtual BOOLEAN,
    location TEXT,
    qr_code TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Attendees table
  db.run(`CREATE TABLE IF NOT EXISTS attendees (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    show_id TEXT,
    selfie TEXT,
    location TEXT,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (show_id) REFERENCES shows(id)
  )`);

  // Messages table
  db.run(`CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    show_id TEXT,
    user_id TEXT,
    user_name TEXT,
    user_avatar TEXT,
    content TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (show_id) REFERENCES shows(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);

  // Sessions table
  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    show_id TEXT,
    session_token TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (show_id) REFERENCES shows(id)
  )`);
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => {
    cb(null, uuidv4() + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } });

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'linkedup_secret_key';

// Helper function to sanitize show ID (remove spaces and special characters)
const sanitizeId = (str) => {
  if (!str) return 'show';
  return str.toString().trim().replace(/[^a-zA-Z0-9]/g, '').substring(0, 10);
};

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('join-show', ({ showId, userId, userName, userAvatar }) => {
    socket.join(`show_${showId}`);
    socket.data.showId = showId;
    socket.data.userId = userId;
    
    db.run(
      'UPDATE attendees SET last_active_at = CURRENT_TIMESTAMP WHERE user_id = ? AND show_id = ?',
      [userId, showId]
    );
    
    socket.to(`show_${showId}`).emit('user-joined', {
      userId,
      userName,
      userAvatar,
      joinedAt: new Date()
    });
    
    console.log(`User ${userId} joined show ${showId}`);
  });

  socket.on('send-message', async ({ showId, userId, userName, userAvatar, content }) => {
    const messageId = uuidv4();
    const message = {
      id: messageId,
      showId,
      userId,
      userName,
      userAvatar,
      content,
      timestamp: new Date()
    };
    
    db.run(
      'INSERT INTO messages (id, show_id, user_id, user_name, user_avatar, content, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [messageId, showId, userId, userName, userAvatar, content, message.timestamp.toISOString()]
    );
    
    io.to(`show_${showId}`).emit('new-message', message);
  });

  socket.on('leave-show', ({ showId, userId }) => {
    socket.leave(`show_${showId}`);
    socket.to(`show_${showId}`).emit('user-left', { userId });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    if (socket.data.showId && socket.data.userId) {
      socket.to(`show_${socket.data.showId}`).emit('user-left', { userId: socket.data.userId });
    }
  });
});

// ============= API ROUTES =============

// Root API endpoint
app.get('/api', (req, res) => {
  res.json({ 
    message: 'LinkUp API is running!',
    version: '1.0.0',
    endpoints: {
      shows: 'GET /api/shows',
      createShow: 'POST /api/shows',
      getShow: 'GET /api/shows/:showId',
      deleteShow: 'DELETE /api/shows/:showId',
      joinShow: 'POST /api/shows/:showId/join',
      attendees: 'GET /api/shows/:showId/attendees',
      messages: 'GET /api/shows/:showId/messages',
      auth: 'POST /api/auth/phone',
      remainingTime: 'GET /api/shows/:showId/remaining-time'
    }
  });
});

// GET all shows
app.get('/api/shows', (req, res) => {
  db.all('SELECT * FROM shows ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      console.error('Error fetching shows:', err);
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows || []);
  });
});

// GET single show
app.get('/api/shows/:showId', (req, res) => {
  const { showId } = req.params;
  
  db.get('SELECT * FROM shows WHERE id = ?', [showId], (err, show) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!show) {
      res.status(404).json({ error: 'Show not found' });
      return;
    }
    
    const now = new Date();
    const scheduledTime = new Date(show.scheduled_time);
    const expiryTime = new Date(show.expiry_time);
    
    let status = 'upcoming';
    if (now >= scheduledTime && now <= expiryTime) {
      status = 'live';
    } else if (now > expiryTime) {
      status = 'ended';
    }
    
    res.json({
      id: show.id,
      name: show.name,
      hostId: show.host_id,
      scheduledTime: show.scheduled_time,
      expiryTime: show.expiry_time,
      duration: show.duration,
      isVirtual: show.is_virtual === 1,
      location: show.location,
      qrCode: show.qr_code,
      status
    });
  });
});

// CREATE show
app.post('/api/shows', async (req, res) => {
  const { name, hostId, scheduledTime, duration, isVirtual, location } = req.body;
  
  // Sanitize the name to create a clean ID (no spaces)
  const cleanName = sanitizeId(name);
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  const showId = `${cleanName}_${randomStr}`;
  
  const scheduledDateTime = new Date(scheduledTime);
  const expiryTime = new Date(scheduledDateTime.getTime() + duration * 60 * 60 * 1000);
  
  // Generate QR code
  const qrUrl = `http://localhost:3000/join/${showId}`;
  const qrCode = await QRCode.toDataURL(qrUrl);
  
  db.run(
    `INSERT INTO shows (id, name, host_id, scheduled_time, expiry_time, duration, is_virtual, location, qr_code) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [showId, name, hostId || 'admin', scheduledDateTime.toISOString(), expiryTime.toISOString(), duration, isVirtual ? 1 : 0, location, qrCode],
    function(err) {
      if (err) {
        console.error('Error creating show:', err);
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ 
        success: true, 
        showId, 
        qrCode, 
        expiryTime,
        message: `Show created successfully!`
      });
    }
  );
});

// DELETE show
app.delete('/api/shows/:showId', (req, res) => {
  const { showId } = req.params;
  
  db.run('DELETE FROM attendees WHERE show_id = ?', [showId], (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    db.run('DELETE FROM messages WHERE show_id = ?', [showId], (err) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      db.run('DELETE FROM shows WHERE id = ?', [showId], function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        res.json({ success: true, message: 'Show deleted successfully' });
      });
    });
  });
});

// Get show attendees
app.get('/api/shows/:showId/attendees', (req, res) => {
  const { showId } = req.params;
  
  db.all(
    `SELECT a.*, COALESCE(u.name, 'Anonymous') as name, u.avatar 
     FROM attendees a 
     LEFT JOIN users u ON a.user_id = u.id 
     WHERE a.show_id = ? AND a.last_active_at > datetime('now', '-30 minutes')
     ORDER BY a.joined_at DESC`,
    [showId],
    (err, attendees) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      console.log(`Attendees for ${showId}:`, attendees.length);
      res.json(attendees || []);
    }
  );
});

// Get show messages
app.get('/api/shows/:showId/messages', (req, res) => {
  const { showId } = req.params;
  
  db.all(
    'SELECT * FROM messages WHERE show_id = ? ORDER BY timestamp ASC LIMIT 100',
    [showId],
    (err, messages) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(messages || []);
    }
  );
});

// User signup/login with Phone
app.post('/api/auth/phone', (req, res) => {
  const { phone, name } = req.body;
  const userId = uuidv4();
  
  db.get('SELECT * FROM users WHERE phone = ?', [phone], (err, user) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (user) {
      const token = jwt.sign({ userId: user.id, phone: user.phone }, JWT_SECRET);
      res.json({ user, token });
    } else {
      db.run(
        'INSERT INTO users (id, name, phone, auth_provider) VALUES (?, ?, ?, ?)',
        [userId, name || `User_${phone.slice(-4)}`, phone, 'phone'],
        function(err) {
          if (err) {
            res.status(500).json({ error: err.message });
            return;
          }
          const newUser = { id: userId, name: name || `User_${phone.slice(-4)}`, phone, auth_provider: 'phone' };
          const token = jwt.sign({ userId, phone }, JWT_SECRET);
          res.json({ user: newUser, token });
        }
      );
    }
  });
});

// Join show
app.post('/api/shows/:showId/join', upload.single('selfie'), (req, res) => {
  const { showId } = req.params;
  const { userId, location } = req.body;
  const attendeeId = uuidv4();
  const selfiePath = req.file ? `/uploads/${req.file.filename}` : null;
  
  db.get(
    'SELECT * FROM attendees WHERE user_id = ? AND show_id = ?',
    [userId, showId],
    (err, existing) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      if (existing) {
        db.run(
          'UPDATE attendees SET selfie = ?, location = ?, last_active_at = CURRENT_TIMESTAMP WHERE id = ?',
          [selfiePath, location, existing.id],
          function(err) {
            if (err) {
              res.status(500).json({ error: err.message });
              return;
            }
            
            const sessionToken = uuidv4();
            db.run(
              'INSERT OR REPLACE INTO sessions (id, user_id, show_id, session_token) VALUES (?, ?, ?, ?)',
              [uuidv4(), userId, showId, sessionToken]
            );
            
            res.json({ attendeeId: existing.id, sessionToken });
          }
        );
      } else {
        db.run(
          'INSERT INTO attendees (id, user_id, show_id, selfie, location) VALUES (?, ?, ?, ?, ?)',
          [attendeeId, userId, showId, selfiePath, location],
          function(err) {
            if (err) {
              res.status(500).json({ error: err.message });
              return;
            }
            
            const sessionToken = uuidv4();
            db.run(
              'INSERT INTO sessions (id, user_id, show_id, session_token) VALUES (?, ?, ?, ?)',
              [uuidv4(), userId, showId, sessionToken]
            );
            
            res.json({ attendeeId, sessionToken });
          }
        );
      }
    }
  );
});

// Check previous session
app.get('/api/sessions/check', (req, res) => {
  const { sessionToken, showId, userId } = req.query;
  
  db.get(
    'SELECT * FROM sessions WHERE session_token = ? AND show_id = ? AND user_id = ?',
    [sessionToken, showId, userId],
    (err, session) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ hasSession: !!session });
    }
  );
});

// Update attendee last active
app.post('/api/attendees/:attendeeId/heartbeat', (req, res) => {
  const { attendeeId } = req.params;
  
  db.run(
    'UPDATE attendees SET last_active_at = CURRENT_TIMESTAMP WHERE id = ?',
    [attendeeId],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ success: true });
    }
  );
});

// Get remaining time
app.get('/api/shows/:showId/remaining-time', (req, res) => {
  const { showId } = req.params;
  
  db.get('SELECT expiry_time FROM shows WHERE id = ?', [showId], (err, show) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!show) {
      res.status(404).json({ error: 'Show not found' });
      return;
    }
    
    const now = new Date();
    const expiryTime = new Date(show.expiry_time);
    const remainingSeconds = Math.max(0, Math.floor((expiryTime - now) / 1000));
    
    res.json({ remainingSeconds });
  });
});

// Debug endpoint - list all shows (for troubleshooting)
app.get('/api/debug/shows', (req, res) => {
  db.all('SELECT id, name, scheduled_time, expiry_time FROM shows', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ 
      count: rows.length,
      shows: rows 
    });
  });
});

// Clear all shows (for testing - remove in production)
app.delete('/api/debug/clear-shows', (req, res) => {
  db.run('DELETE FROM attendees', (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    db.run('DELETE FROM messages', (err) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      db.run('DELETE FROM shows', function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ success: true, message: 'All shows cleared' });
      });
    });
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n✅ LinkUp Server Running Successfully!`);
  console.log(`📍 Server URL: http://localhost:${PORT}`);
  console.log(`📡 API URL: http://localhost:${PORT}/api`);
  console.log(`📺 Shows API: http://localhost:${PORT}/api/shows`);
  console.log(`🔍 Debug API: http://localhost:${PORT}/api/debug/shows`);
  console.log(`\n🎭 Admin Panel: http://localhost:3000/admin`);
  console.log(`📱 Join Page: http://localhost:3000`);
  console.log(`\n💡 Tip: Show IDs are automatically sanitized (no spaces allowed)\n`);
});