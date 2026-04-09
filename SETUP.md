# 🏠 HostelOS — Smart Hostel Management System
## Complete Beginner Setup Guide

---

## 📁 FILES IN THIS PROJECT

```
hostel-project/
├── server.js        ← Backend (Node.js + Express)
├── package.json     ← Node.js dependencies list
├── hostel.sql       ← Database (MySQL schema + sample data)
├── index.html       ← Frontend (everything in one file)
└── SETUP.md         ← This guide
```

---

## STEP 1 — Install Node.js

1. Go to: https://nodejs.org
2. Download the **LTS version** (green button)
3. Install it (click Next → Next → Install)
4. To verify, open **Command Prompt** (Windows) or **Terminal** (Mac/Linux) and type:
   ```
   node --version
   ```
   You should see something like: `v20.x.x`

---

## STEP 2 — Install MySQL

**Option A: XAMPP (Easiest for beginners)**
1. Go to: https://www.apachefriends.org
2. Download XAMPP for your OS
3. Install it
4. Open XAMPP Control Panel
5. Click **Start** next to **MySQL**

**Option B: MySQL directly**
1. Go to: https://dev.mysql.com/downloads/installer/
2. Download MySQL Installer
3. Install with default settings
4. Remember your root password!

---

## STEP 3 — Import the Database

**Using phpMyAdmin (if you used XAMPP):**
1. Open browser → go to: `http://localhost/phpmyadmin`
2. Click **New** on the left sidebar
3. Type database name: `hostel_db`
4. Click **Create**
5. Click on `hostel_db` in the left sidebar
6. Click the **Import** tab at the top
7. Click **Choose File** → select `hostel.sql`
8. Click **Go** at the bottom

**Using MySQL Command Line:**
```bash
mysql -u root -p
# Enter your password
CREATE DATABASE hostel_db;
USE hostel_db;
SOURCE /path/to/hostel.sql;
```

---

## STEP 4 — Configure Database Password

Open `server.js` and find this section (around line 30):

```javascript
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',     ← PUT YOUR MYSQL PASSWORD HERE (leave empty if XAMPP)
  database: 'hostel_db',
```

- If you used **XAMPP**: leave `password: ''` (empty)
- If you installed **MySQL directly**: enter your root password

---

## STEP 5 — Install Backend Dependencies

1. Open **Command Prompt / Terminal**
2. Navigate to your project folder:
   ```bash
   cd path/to/hostel-project
   # Example: cd C:\Users\YourName\Desktop\hostel-project
   ```
3. Run this command:
   ```bash
   npm install
   ```
   This installs: express, mysql2, bcrypt, jsonwebtoken, multer, cors

Wait for it to finish. You'll see a `node_modules` folder created.

---

## STEP 6 — Run the Backend

In the same terminal:
```bash
node server.js
```

You should see:
```
✅ Database connected successfully
╔═══════════════════════════════════════╗
║  🏠 Hostel Management System          ║
║  Backend running on port 3000         ║
╚═══════════════════════════════════════╝
```

**Keep this terminal open!** The backend must stay running.

---

## STEP 7 — Open the Frontend

1. Find the `index.html` file
2. **Double-click** to open in your browser
   OR right-click → Open with → Chrome/Firefox

That's it! The app should load with the landing page.

---

## 🔑 DEMO LOGIN CREDENTIALS

| Role       | Email                   | Password    |
|------------|-------------------------|-------------|
| Student    | student1@hostel.com     | password123 |
| Warden     | warden@hostel.com       | password123 |
| Staff      | staff1@hostel.com       | password123 |
| Management | management@hostel.com   | password123 |

Click the role tabs on the login screen to auto-fill credentials!

---

## 🔗 HOW EVERYTHING CONNECTS

```
Browser (index.html)
        ↓
    fetch() API calls
        ↓
Node.js Backend (server.js on port 3000)
        ↓
    mysql2 library
        ↓
MySQL Database (hostel_db)
```

1. **Frontend** (index.html) runs in your browser
2. When you do something (login, raise complaint), it sends a `fetch()` request to `http://localhost:3000/api/...`
3. The **backend** (server.js) receives the request, processes it
4. Backend queries the **MySQL database** and returns data
5. Frontend displays the data

---

## 🚀 FEATURES BY ROLE

### 👨‍🎓 Student
- Dashboard with stats
- Raise complaints (with image upload)
- Track complaint status
- View cleaning schedule
- Rate cleaning quality
- Notifications

### 👮 Warden
- Full complaints management
- Assign complaints to staff
- Change complaint status
- Create & assign cleaning tasks
- Room overview map
- Activity log
- Student directory

### 🧹 Cleaning Staff
- View assigned tasks
- Start tasks
- Upload photo proof
- Mark tasks complete
- View task history

### 📊 Management
- Analytics dashboard with charts
- Category breakdown charts
- Resolution rate donut chart
- All complaints view
- All users view
- Activity timeline

---

## ❓ TROUBLESHOOTING

**"Database connection failed"**
- Make sure MySQL is running (check XAMPP Control Panel)
- Check the password in server.js

**"Cannot GET /api/..."**
- Make sure `node server.js` is running
- Check if port 3000 is free

**"Invalid credentials" on login**
- Make sure database was imported correctly
- Try: student1@hostel.com / password123

**CORS error in browser**
- Make sure backend is running on port 3000
- The `cors` package is installed (run `npm install` again)

**Image upload not working**
- An `uploads/` folder is auto-created next to server.js
- Make sure the backend is running when uploading

---

## 📡 API ENDPOINTS

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Get current user |
| PUT | /api/auth/profile | Update profile |
| GET | /api/complaints | Get complaints |
| POST | /api/complaints | Create complaint |
| PUT | /api/complaints/:id | Update complaint |
| GET | /api/tasks | Get cleaning tasks |
| POST | /api/tasks | Create task |
| PUT | /api/tasks/:id | Update task |
| GET | /api/stats | Dashboard statistics |
| GET | /api/notifications | Get notifications |
| PUT | /api/notifications/read-all | Mark all read |
| GET | /api/rooms | Get all rooms |
| GET | /api/users | Get all users |

---

Made with ❤️ for Final Year Project
