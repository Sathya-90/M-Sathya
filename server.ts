import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("attendance.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    gender TEXT,
    department TEXT,
    face_descriptor TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'Present',
    liveness_score REAL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event TEXT,
    details TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get("/api/users", (req, res) => {
    const users = db.prepare("SELECT * FROM users").all();
    res.json(users);
  });

  app.post("/api/users", (req, res) => {
    const { name, role, gender, department, faceDescriptor } = req.body;
    const info = db.prepare(
      "INSERT INTO users (name, role, gender, department, face_descriptor) VALUES (?, ?, ?, ?, ?)"
    ).run(name, role, gender, department, JSON.stringify(faceDescriptor));
    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/attendance", (req, res) => {
    const attendance = db.prepare(`
      SELECT a.*, u.name, u.role, u.department 
      FROM attendance a 
      JOIN users u ON a.user_id = u.id 
      ORDER BY a.timestamp DESC
    `).all();
    res.json(attendance);
  });

  app.post("/api/attendance", (req, res) => {
    const { userId, livenessScore } = req.body;
    
    // Check if already marked today to prevent duplicates
    const today = new Date().toISOString().split('T')[0];
    const existing = db.prepare(
      "SELECT id FROM attendance WHERE user_id = ? AND date(timestamp) = date('now')"
    ).get(userId);

    if (existing) {
      return res.status(400).json({ error: "Attendance already marked for today" });
    }

    const info = db.prepare(
      "INSERT INTO attendance (user_id, liveness_score) VALUES (?, ?)"
    ).run(userId, livenessScore);
    
    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/stats", (req, res) => {
    const totalUsers = db.prepare("SELECT COUNT(*) as count FROM users").get().count;
    const todayAttendance = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE date(timestamp) = date('now')").get().count;
    const history = db.prepare(`
      SELECT date(timestamp) as date, COUNT(*) as count 
      FROM attendance 
      GROUP BY date(timestamp) 
      ORDER BY date DESC 
      LIMIT 7
    `).all();
    
    res.json({ totalUsers, todayAttendance, history });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
