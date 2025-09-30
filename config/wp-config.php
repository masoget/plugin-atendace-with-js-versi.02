<?php
// Database configuration for WordPress integration
global $wpdb;

// WordPress database connection settings
define('DB_HOST', DB_HOST);
define('DB_USER', DB_USER);
define('DB_PASSWORD', DB_PASSWORD);
define('DB_NAME', DB_NAME);

// Table names
define('STUDENTS_TABLE', $wpdb->prefix . 'pqq_students');
define('ATTENDANCES_TABLE', $wpdb->prefix . 'pqq_attendances');
define('USERS_TABLE', $wpdb->prefix . 'pqq_users');