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
const cron = require('node-cron');

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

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

// Sync database and start server
const PORT = process.env.PORT || 3000;

sequelize.sync({ alter: true })
  .then(async () => {
    // Initialize Telegram service
    await telegramService.initialize();
    
    app.listen(PORT, () => {
      console.log(`Server berjalan di port ${PORT}`);
      
      // Show info about scheduled task
      console.log('Weekly report scheduler: Active - Every Friday at 13:00 WIB');
    });
  })
  .catch(err => {
    console.error('Gagal menyambung ke database:', err);
  });