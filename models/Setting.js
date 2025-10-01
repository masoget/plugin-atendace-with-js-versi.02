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
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  },
  setting_value: {
    type: DataTypes.STRING(255),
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
  timestamps: false,
  // Use raw queries to match WordPress dbDelta behavior
  hooks: {
    beforeCreate: (setting, options) => {
      setting.created_at = new Date();
      setting.updated_at = new Date();
    },
    beforeUpdate: (setting, options) => {
      setting.updated_at = new Date();
    }
  }
});

module.exports = Setting;