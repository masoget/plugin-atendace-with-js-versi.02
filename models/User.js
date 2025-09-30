const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Get WordPress table prefix
const WP_PREFIX = process.env.WP_PREFIX || 'wp_';

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  password_hash: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.ENUM('admin', 'teacher'),
    allowNull: false
  }
}, {
  tableName: WP_PREFIX + 'pqq_users',
  timestamps: false
});

module.exports = User;