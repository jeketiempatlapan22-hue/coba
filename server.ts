import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const db = new Database('database.sqlite');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY,
    is_live BOOLEAN DEFAULT 0,
    title TEXT,
    description TEXT,
    m3u8_url TEXT,
    youtube_chat_url TEXT,
    user_password TEXT
  );
`);

// Insert default settings if not exists
const stmt = db.prepare('SELECT COUNT(*) as count FROM settings');
const count = stmt.get() as { count: number };
if (count.count === 0) {
  db.prepare(`
    INSERT INTO settings (id, is_live, title, description, m3u8_url, youtube_chat_url, user_password)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    1,
    0,
    'Kajian Ramadhan',
    'Selamat datang di siaran langsung RealTimeStream.',
    'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    'https://www.youtube.com/live_chat?v=5qap5aO4i9A',
    'Stream1'
  );
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
    },
  });

  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get('/api/settings', (req, res) => {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    res.json(settings);
  });

  app.post('/api/settings', (req, res) => {
    const { password, is_live, title, description, m3u8_url, youtube_chat_url, user_password } = req.body;
    
    if (password !== 'dhatul01') {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const stmt = db.prepare(`
      UPDATE settings 
      SET is_live = ?, title = ?, description = ?, m3u8_url = ?, youtube_chat_url = ?, user_password = ?
      WHERE id = 1
    `);
    
    stmt.run(
      is_live ? 1 : 0,
      title,
      description,
      m3u8_url,
      youtube_chat_url,
      user_password
    );

    // Broadcast settings update to all clients
    const updatedSettings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    io.emit('settings_update', updatedSettings);

    res.json({ success: true });
  });

  app.post('/api/verify-password', (req, res) => {
    const { password } = req.body;
    
    if (password === 'dhatul01') {
      return res.json({ role: 'admin' });
    }

    const settings = db.prepare('SELECT user_password FROM settings WHERE id = 1').get() as { user_password: string };
    if (password === settings.user_password) {
      return res.json({ role: 'user' });
    }

    res.status(401).json({ error: 'Invalid password' });
  });

  // Socket.io for viewer count
  let viewerCount = 0;
  io.on('connection', (socket) => {
    viewerCount++;
    io.emit('viewer_count', viewerCount);

    socket.on('disconnect', () => {
      viewerCount--;
      io.emit('viewer_count', viewerCount);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
