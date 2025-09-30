const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Student = require('./Student');

// Get WordPress table prefix
const WP_PREFIX = process.env.WP_PREFIX || 'wp_';

const Attendance = sequelize.define('Attendance', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  student_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: Student,
      key: 'id'
    }
  },
  check_in_time: {
    type: DataTypes.DATE,
    allowNull: true
  },
  check_out_time: {
    type: DataTypes.DATE,
    allowNull: true
  },
  attendance_date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('Hadir', 'Izin', 'Sakit', 'Alpha'),
    defaultValue: 'Hadir'
  }
}, {
  tableName: WP_PREFIX + 'pqq_attendances',
  timestamps: false
});

// Define association
Attendance.belongsTo(Student, { foreignKey: 'student_id' });
Student.hasMany(Attendance, { foreignKey: 'student_id' });

module.exports = Attendance;