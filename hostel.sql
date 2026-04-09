-- ============================================
-- SMART HOSTEL MANAGEMENT SYSTEM
-- Full Database Schema + Sample Data
-- ============================================

CREATE DATABASE IF NOT EXISTS hostel_db;
USE hostel_db;

-- ============================================
-- USERS TABLE (all roles in one table)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('student','warden','staff','management') NOT NULL,
  room_number VARCHAR(10),
  phone VARCHAR(15),
  avatar_url VARCHAR(255),
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- COMPLAINTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category ENUM('electrical','plumbing','furniture','cleanliness','internet','security','other') NOT NULL,
  priority ENUM('low','medium','high','urgent') DEFAULT 'medium',
  status ENUM('pending','in_progress','resolved','closed') DEFAULT 'pending',
  assigned_to INT,
  image_url VARCHAR(255),
  resolution_note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL,
  FOREIGN KEY (student_id) REFERENCES users(id),
  FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- ============================================
-- CLEANING TASKS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS cleaning_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_number VARCHAR(10) NOT NULL,
  assigned_to INT,
  assigned_by INT NOT NULL,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  status ENUM('scheduled','in_progress','completed','skipped') DEFAULT 'scheduled',
  proof_image_url VARCHAR(255),
  notes TEXT,
  feedback_rating INT CHECK (feedback_rating BETWEEN 1 AND 5),
  feedback_comment TEXT,
  feedback_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (assigned_to) REFERENCES users(id),
  FOREIGN KEY (assigned_by) REFERENCES users(id)
);

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('complaint','task','system','feedback') DEFAULT 'system',
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ============================================
-- ACTIVITY LOGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INT,
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ============================================
-- ROOMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_number VARCHAR(10) UNIQUE NOT NULL,
  floor INT NOT NULL,
  capacity INT DEFAULT 2,
  current_occupants INT DEFAULT 0,
  status ENUM('available','occupied','maintenance','closed') DEFAULT 'available',
  last_cleaned TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- SAMPLE DATA
-- ============================================

-- Password for all sample users: "password123" (bcrypt hash)
INSERT INTO users (name, email, password, role, room_number, phone) VALUES
('Admin Management', 'management@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'management', NULL, '9800000001'),
('Mr. Sharma Warden', 'warden@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'warden', NULL, '9800000002'),
('Raju Cleaner', 'staff1@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'staff', NULL, '9800000003'),
('Mohan Staff', 'staff2@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'staff', NULL, '9800000004'),
('Arjun Kumar', 'student1@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 'A-101', '9800000005'),
('Priya Singh', 'student2@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 'A-102', '9800000006'),
('Rahul Verma', 'student3@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 'B-201', '9800000007'),
('Sneha Patel', 'student4@hostel.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 'B-202', '9800000008');

INSERT INTO rooms (room_number, floor, capacity, current_occupants, status) VALUES
('A-101', 1, 2, 1, 'occupied'),
('A-102', 1, 2, 1, 'occupied'),
('A-103', 1, 2, 0, 'available'),
('B-201', 2, 2, 1, 'occupied'),
('B-202', 2, 2, 1, 'occupied'),
('B-203', 2, 2, 0, 'available'),
('C-301', 3, 3, 0, 'maintenance'),
('C-302', 3, 3, 0, 'available');

INSERT INTO complaints (student_id, title, description, category, priority, status, assigned_to) VALUES
(5, 'Fan not working', 'The ceiling fan in my room stopped working suddenly. Its very hot.', 'electrical', 'high', 'in_progress', 3),
(6, 'Leaking tap', 'The bathroom tap is leaking constantly since 2 days.', 'plumbing', 'medium', 'pending', NULL),
(7, 'Broken chair', 'Study chair is broken and uncomfortable.', 'furniture', 'low', 'resolved', 3),
(5, 'No internet connection', 'WiFi is not working in my room for the past 3 hours.', 'internet', 'urgent', 'pending', NULL),
(8, 'Room not cleaned', 'Room was not cleaned this week as per schedule.', 'cleanliness', 'medium', 'in_progress', 4);

INSERT INTO cleaning_tasks (room_number, assigned_to, assigned_by, scheduled_date, scheduled_time, status, notes) VALUES
('A-101', 3, 2, CURDATE(), '09:00:00', 'completed', 'Regular morning cleaning'),
('A-102', 3, 2, CURDATE(), '10:00:00', 'scheduled', 'Include bathroom deep clean'),
('B-201', 4, 2, CURDATE(), '11:00:00', 'in_progress', 'Weekly thorough cleaning'),
('B-202', 4, 2, CURDATE(), '14:00:00', 'scheduled', 'Regular cleaning'),
('A-103', 3, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:00:00', 'scheduled', 'Prepare room for new student');

INSERT INTO notifications (user_id, title, message, type) VALUES
(5, 'Complaint Update', 'Your complaint about Fan not working is now In Progress.', 'complaint'),
(5, 'Complaint Update', 'Your complaint about WiFi has been received and is Pending.', 'complaint'),
(6, 'Complaint Received', 'Your complaint about leaking tap has been submitted.', 'complaint'),
(3, 'New Task Assigned', 'You have been assigned to clean Room A-102 today.', 'task'),
(4, 'New Task Assigned', 'You have a cleaning task for Room B-201 today.', 'task');

INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details) VALUES
(2, 'assign_complaint', 'complaint', 1, 'Assigned complaint #1 to Raju Cleaner'),
(2, 'create_task', 'cleaning_task', 1, 'Created cleaning task for A-101'),
(3, 'complete_task', 'cleaning_task', 1, 'Marked A-101 cleaning as completed'),
(5, 'create_complaint', 'complaint', 1, 'Student raised complaint about fan'),
(5, 'create_complaint', 'complaint', 4, 'Student raised complaint about WiFi');
