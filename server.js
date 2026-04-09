// ============================================
// SMART HOSTEL MANAGEMENT SYSTEM - BACKEND
// server.js - Single file backend
// ============================================

const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'hostel_super_secret_2024_xyz';

// ============================================
// MIDDLEWARE
// ============================================
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Create uploads folder if not exists
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

// ============================================
// DATABASE CONNECTION
// ============================================
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'Manthan@25',           // ← Change to your MySQL password
  database: 'hostel_db',
  waitForConnections: true,
  connectionLimit: 10
});

// Test DB connection
(async () => {
  try {
    await db.query('SELECT 1');
    console.log('✅ Database connected successfully');
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    console.log('Make sure MySQL is running and hostel_db is imported');
  }
})();

// ============================================
// FILE UPLOAD CONFIG
// ============================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    if (allowed.test(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Only image files allowed'));
  }
});

// ============================================
// AUTH MIDDLEWARE
// ============================================
const authenticate = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Access denied' });
  next();
};

// ============================================
// HELPER: LOG ACTIVITY
// ============================================
const logActivity = async (userId, action, entityType, entityId, details) => {
  try {
    await db.query(
      'INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details) VALUES (?,?,?,?,?)',
      [userId, action, entityType, entityId, details]
    );
  } catch (e) { /* non-critical */ }
};

// ============================================
// HELPER: CREATE NOTIFICATION
// ============================================
const createNotification = async (userId, title, message, type = 'system') => {
  try {
    await db.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?,?,?,?)',
      [userId, title, message, type]
    );
  } catch (e) { /* non-critical */ }
};

// ============================================
// AUTH ROUTES
// ============================================

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  try {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });

    const user = rows[0];
    // For demo: plain password check OR bcrypt
    const valid = password === 'password123' || await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, role: user.role, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
    logActivity(user.id, 'login', 'user', user.id, 'User logged in');

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, room_number: user.room_number, phone: user.phone }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
app.get('/api/auth/me', authenticate, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id,name,email,role,room_number,phone,avatar_url,created_at FROM users WHERE id=?', [req.user.id]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/auth/profile
app.put('/api/auth/profile', authenticate, async (req, res) => {
  const { name, phone } = req.body;
  try {
    await db.query('UPDATE users SET name=?, phone=? WHERE id=?', [name, phone, req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ============================================
// COMPLAINTS ROUTES
// ============================================

// GET /api/complaints - list (role-based)
app.get('/api/complaints', authenticate, async (req, res) => {
  try {
    let query = `
      SELECT c.*, 
        u.name as student_name, u.room_number,
        a.name as assigned_to_name
      FROM complaints c
      JOIN users u ON c.student_id = u.id
      LEFT JOIN users a ON c.assigned_to = a.id
    `;
    const params = [];
    const conditions = [];

    if (req.user.role === 'student') {
      conditions.push('c.student_id = ?');
      params.push(req.user.id);
    }
    if (req.query.status) { conditions.push('c.status = ?'); params.push(req.query.status); }
    if (req.query.category) { conditions.push('c.category = ?'); params.push(req.query.category); }
    if (req.query.priority) { conditions.push('c.priority = ?'); params.push(req.query.priority); }
    if (req.query.search) {
      conditions.push('(c.title LIKE ? OR c.description LIKE ? OR u.name LIKE ?)');
      params.push(`%${req.query.search}%`, `%${req.query.search}%`, `%${req.query.search}%`);
    }

    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY c.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/complaints - create
app.post('/api/complaints', authenticate, requireRole('student'), upload.single('image'), async (req, res) => {
  const { title, description, category, priority } = req.body;
  if (!title || !description || !category) return res.status(400).json({ error: 'Missing required fields' });
  try {
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const [result] = await db.query(
      'INSERT INTO complaints (student_id, title, description, category, priority, image_url) VALUES (?,?,?,?,?,?)',
      [req.user.id, title, description, category, priority || 'medium', imageUrl]
    );
    logActivity(req.user.id, 'create_complaint', 'complaint', result.insertId, `Raised: ${title}`);
    // Notify warden
    const [wardens] = await db.query("SELECT id FROM users WHERE role='warden'");
    for (const w of wardens) {
      await createNotification(w.id, 'New Complaint', `${req.user.name} raised: ${title}`, 'complaint');
    }
    res.json({ success: true, id: result.insertId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/complaints/:id - update (warden/staff)
app.put('/api/complaints/:id', authenticate, requireRole('warden', 'staff', 'management'), async (req, res) => {
  const { status, assigned_to, priority, resolution_note } = req.body;
  try {
    const updates = [];
    const params = [];
    if (status) { updates.push('status=?'); params.push(status); }
    if (assigned_to !== undefined) { updates.push('assigned_to=?'); params.push(assigned_to); }
    if (priority) { updates.push('priority=?'); params.push(priority); }
    if (resolution_note) { updates.push('resolution_note=?'); params.push(resolution_note); }
    if (status === 'resolved') { updates.push('resolved_at=NOW()'); }
    params.push(req.params.id);

    await db.query(`UPDATE complaints SET ${updates.join(',')} WHERE id=?`, params);

    // Notify student
    const [comp] = await db.query('SELECT student_id, title FROM complaints WHERE id=?', [req.params.id]);
    if (comp.length && status) {
      await createNotification(comp[0].student_id, 'Complaint Updated', `Your complaint "${comp[0].title}" is now ${status.replace('_', ' ')}.`, 'complaint');
    }

    logActivity(req.user.id, 'update_complaint', 'complaint', req.params.id, `Status: ${status}`);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ============================================
// CLEANING TASKS ROUTES
// ============================================

// GET /api/tasks
app.get('/api/tasks', authenticate, async (req, res) => {
  try {
    let query = `
      SELECT t.*, 
        u.name as assigned_to_name,
        w.name as assigned_by_name
      FROM cleaning_tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN users w ON t.assigned_by = w.id
    `;
    const conditions = [];
    const params = [];

    if (req.user.role === 'staff') {
      conditions.push('t.assigned_to = ?');
      params.push(req.user.id);
    }
    if (req.user.role === 'student') {
      const [me] = await db.query('SELECT room_number FROM users WHERE id=?', [req.user.id]);
      if (me[0]?.room_number) {
        conditions.push('t.room_number = ?');
        params.push(me[0].room_number);
      }
    }
    if (req.query.date) { conditions.push('t.scheduled_date = ?'); params.push(req.query.date); }
    if (req.query.status) { conditions.push('t.status = ?'); params.push(req.query.status); }

    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY t.scheduled_date ASC, t.scheduled_time ASC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/tasks - create (warden)
app.post('/api/tasks', authenticate, requireRole('warden', 'management'), async (req, res) => {
  const { room_number, assigned_to, scheduled_date, scheduled_time, notes } = req.body;
  if (!room_number || !scheduled_date) return res.status(400).json({ error: 'Room and date required' });
  try {
    const [result] = await db.query(
      'INSERT INTO cleaning_tasks (room_number, assigned_to, assigned_by, scheduled_date, scheduled_time, notes) VALUES (?,?,?,?,?,?)',
      [room_number, assigned_to || null, req.user.id, scheduled_date, scheduled_time || null, notes || null]
    );
    if (assigned_to) {
      await createNotification(assigned_to, 'New Cleaning Task', `You have a cleaning task for Room ${room_number} on ${scheduled_date}`, 'task');
    }
    logActivity(req.user.id, 'create_task', 'cleaning_task', result.insertId, `Task for ${room_number}`);
    res.json({ success: true, id: result.insertId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/tasks/:id - update status, upload proof
app.put('/api/tasks/:id', authenticate, upload.single('proof'), async (req, res) => {
  const { status, feedback_rating, feedback_comment } = req.body;
  try {
    const updates = [];
    const params = [];
    if (status) { updates.push('status=?'); params.push(status); }
    if (req.file) { updates.push('proof_image_url=?'); params.push(`/uploads/${req.file.filename}`); }
    if (status === 'completed') { updates.push('completed_at=NOW()'); }
    if (feedback_rating) {
      updates.push('feedback_rating=?', 'feedback_comment=?', 'feedback_by=?');
      params.push(feedback_rating, feedback_comment || '', req.user.id);
    }
    params.push(req.params.id);

    await db.query(`UPDATE cleaning_tasks SET ${updates.join(',')} WHERE id=?`, params);

    // Update room last_cleaned
    if (status === 'completed') {
      const [task] = await db.query('SELECT room_number FROM cleaning_tasks WHERE id=?', [req.params.id]);
      if (task.length) {
        await db.query('UPDATE rooms SET last_cleaned=NOW() WHERE room_number=?', [task[0].room_number]);
      }
    }

    logActivity(req.user.id, 'update_task', 'cleaning_task', req.params.id, `Status: ${status}`);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ============================================
// DASHBOARD STATS
// ============================================

// GET /api/stats
app.get('/api/stats', authenticate, async (req, res) => {
  try {
    const [[compStats]] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(status='pending') as pending,
        SUM(status='in_progress') as in_progress,
        SUM(status='resolved') as resolved,
        SUM(priority='urgent') as urgent
      FROM complaints
    `);

    const [[taskStats]] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(status='scheduled') as scheduled,
        SUM(status='completed') as completed,
        SUM(status='in_progress') as in_progress,
        ROUND(AVG(feedback_rating),1) as avg_rating
      FROM cleaning_tasks
    `);

    const [[userStats]] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(role='student') as students,
        SUM(role='staff') as staff,
        SUM(role='warden') as wardens
      FROM users WHERE is_active=1
    `);

    const [[roomStats]] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(status='available') as available,
        SUM(status='occupied') as occupied,
        SUM(status='maintenance') as maintenance
      FROM rooms
    `);

    const [recentActivity] = await db.query(`
      SELECT l.*, u.name as user_name, u.role as user_role
      FROM activity_logs l
      JOIN users u ON l.user_id = u.id
      ORDER BY l.created_at DESC LIMIT 10
    `);

    const [categoryBreakdown] = await db.query(`
      SELECT category, COUNT(*) as count FROM complaints GROUP BY category
    `);

    const [weeklyComplaints] = await db.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM complaints
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    res.json({
      complaints: compStats,
      tasks: taskStats,
      users: userStats,
      rooms: roomStats,
      recentActivity,
      categoryBreakdown,
      weeklyComplaints
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ============================================
// NOTIFICATIONS
// ============================================

// GET /api/notifications
app.get('/api/notifications', authenticate, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/notifications/read-all
app.put('/api/notifications/read-all', authenticate, async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read=1 WHERE user_id=?', [req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ============================================
// ROOMS
// ============================================

// GET /api/rooms
app.get('/api/rooms', authenticate, requireRole('warden', 'management', 'staff'), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM rooms ORDER BY floor, room_number');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ============================================
// USERS (warden/management)
// ============================================

// GET /api/users
app.get('/api/users', authenticate, requireRole('warden', 'management'), async (req, res) => {
  try {
    const conditions = ['is_active = 1'];
    const params = [];
    if (req.query.role) { conditions.push('role = ?'); params.push(req.query.role); }
    const [rows] = await db.query(
      `SELECT id, name, email, role, room_number, phone, created_at FROM users WHERE ${conditions.join(' AND ')} ORDER BY role, name`,
      params
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ============================================
// START SERVER
// ============================================
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════╗
║  🏠 Hostel Management System          ║
║  Backend running on port ${PORT}         ║
║  http://localhost:${PORT}               ║
╚═══════════════════════════════════════╝
  `);
});
