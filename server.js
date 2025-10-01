const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const sequelize = require('./config/database');
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const attendanceRoutes = require('./routes/attendance');
const reportRoutes = require('./routes/reports');
const settingRoutes = require('./routes/settings');
const telegramService = require('./services/telegramService');
const absentNotificationService = require('./services/absentNotificationService');
const cron = require('node-cron');

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Add request logging middleware to help identify errors
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingRoutes);

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Sistem Absensi QR Code API' });
});

// Get school name route
app.get('/api/school-name', async (req, res) => {
  try {
    const Setting = require('./models/Setting');
    const schoolNameSetting = await Setting.findOne({ 
      where: { setting_name: 'school_name' } 
    });
    
    const schoolName = schoolNameSetting ? schoolNameSetting.setting_value : 'Sistem Absensi QR Code';
    res.json({ schoolName });
  } catch (error) {
    console.error('Error getting school name:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Schedule weekly report to be sent every Friday at 13:00 WIB
// Using CRON expression: 0 13 * * 5 (minute hour day month day-of-week)
// 5 = Friday
cron.schedule('0 13 * * 5', async () => {
  console.log(`Sending weekly reports at ${new Date().toLocaleString('id-ID')}`);
  
  try {
    const result = await telegramService.sendWeeklyReportsToAll();
    console.log('Weekly reports scheduled delivery completed:', result);
  } catch (error) {
    console.error('Error in scheduled weekly report delivery:', error);
  }
}, {
  scheduled: true,
  timezone: "Asia/Jakarta" // WIB timezone
});

// Schedule absent checking to run every hour during school days
// Using CRON expression: 0 * * * 1-5 (minute hour day month day-of-week)
// 1-5 = Monday to Friday
cron.schedule('0 * * * 1-5', async () => {
  console.log(`Checking for absent students at ${new Date().toLocaleString('id-ID')}`);
  
  try {
    await absentNotificationService.checkForAbsentStudents();
  } catch (error) {
    console.error('Error in scheduled absent student checking:', error);
  }
}, {
  scheduled: true,
  timezone: "Asia/Jakarta" // WIB timezone
});

// Schedule late checking to run every hour during school days
cron.schedule('0 * * * 1-5', async () => {
  console.log(`Checking for late students at ${new Date().toLocaleString('id-ID')}`);
  
  try {
    await absentNotificationService.checkForLateStudents();
  } catch (error) {
    console.error('Error in scheduled late student checking:', error);
  }
}, {
  scheduled: true,
  timezone: "Asia/Jakarta" // WIB timezone
});

// Sync database and start server
const PORT = process.env.PORT || 3000;

sequelize.authenticate()
  .then(() => {
    console.log('Connection to database has been established successfully.');
    
    // Sync database and start server
    return sequelize.sync({ alter: true });
  })
  .then(async () => {
    // Initialize Telegram service
    await telegramService.initialize();
    
    app.listen(PORT, () => {
      console.log(`Server berjalan di port ${PORT}`);
      
      // Show info about scheduled task
      console.log('Weekly report scheduler: Active - Every Friday at 13:00 WIB');
      
      // Handle uncaught exceptions to prevent server crash
      process.on('uncaughtException', (err) => {
        console.error('Uncaught Exception:', err);
        console.error(err.stack);
      });
      
      process.on('unhandledRejection', (reason, promise) => {
        console.error('Unhandled Rejection at:', promise, 'reason:', reason);
        console.error(reason instanceof Error ? reason.stack : reason);
      });
    });
  })
  .catch(err => {
    console.error('Gagal menyambung ke database:', err);
    process.exit(1);
  });