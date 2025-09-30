const sequelize = require('./config/database');
const Student = require('./models/Student');
const Attendance = require('./models/Attendance');
const User = require('./models/User');
const Setting = require('./models/Setting');
const bcrypt = require('bcryptjs');

async function setupDatabase() {
  try {
    // Sync database
    await sequelize.sync({ alter: true });
    console.log('Database synced successfully');

    // Check if admin user exists
    const adminUser = await User.findOne({ where: { username: 'admin' } });
    
    if (!adminUser) {
      // Create default admin user
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      
      await User.create({
        username: 'admin',
        password_hash: hashedPassword,
        role: 'admin'
      });
      
      console.log('Default admin user created (username: admin, password: admin123)');
    }

    // Check if sample students exist
    const studentCount = await Student.count();
    
    if (studentCount === 0) {
      // Create sample students
      const sampleStudents = [
        { nis: 'S001', full_name: 'Ahmad Rifai', class_name: 'X-A', parent_phone: '6281234567890' },
        { nis: 'S002', full_name: 'Budi Santoso', class_name: 'X-A', parent_phone: '6281234567891' },
        { nis: 'S003', full_name: 'Citra Dewi', class_name: 'X-B', parent_phone: '6281234567892' },
        { nis: 'S004', full_name: 'Dedy Kurniawan', class_name: 'X-B', parent_phone: '6281234567893' },
        { nis: 'S005', full_name: 'Eka Putri', class_name: 'XI-A', parent_phone: '6281234567894' }
      ];

      for (const studentData of sampleStudents) {
        await Student.create({
          unique_id: require('crypto').randomUUID(),
          ...studentData
        });
      }
      
      console.log('Sample students inserted');
    }

    // Check if default settings exist
    const settingsCount = await Setting.count();
    
    if (settingsCount === 0) {
      // Create default settings
      const defaultSettings = [
        { setting_name: 'check_in_time', setting_value: '07:00:00' },
        { setting_name: 'check_out_time', setting_value: '15:00:00' },
        { setting_name: 'telegram_token', setting_value: '' },
        { setting_name: 'telegram_chat_id', setting_value: '' }
      ];

      for (const setting of defaultSettings) {
        await Setting.create(setting);
      }
      
      console.log('Default settings inserted');
    }

    console.log('Setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Setup failed:', error);
    process.exit(1);
  }
}

setupDatabase();