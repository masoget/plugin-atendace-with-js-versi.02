const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

// Create connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Get WordPress table prefixes from WordPress config
const WP_PREFIX = 'wp_'; // This should match your WordPress table prefix

// Table names
const TABLES = {
  STUDENTS: WP_PREFIX + 'pqq_students',
  ATTENDANCES: WP_PREFIX + 'pqq_attendances',
  USERS: WP_PREFIX + 'pqq_users'
};

module.exports = { pool, TABLES };