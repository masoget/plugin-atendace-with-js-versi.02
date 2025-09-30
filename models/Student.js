const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Get WordPress table prefix
const WP_PREFIX = process.env.WP_PREFIX || 'wp_';

const Student = sequelize.define('Student', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  unique_id: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  nis: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  full_name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  class_name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  parent_phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: WP_PREFIX + 'pqq_students',
  timestamps: false
});

module.exports = Student;