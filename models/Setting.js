const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Get WordPress table prefix
const WP_PREFIX = process.env.WP_PREFIX || 'wp_';

const Setting = sequelize.define('Setting', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  setting_name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  setting_value: {
    type: DataTypes.STRING,
    allowNull: false
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: WP_PREFIX + 'pqq_settings',
  timestamps: false
});

module.exports = Setting;