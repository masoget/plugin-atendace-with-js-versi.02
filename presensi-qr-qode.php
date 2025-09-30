<?php
/**
 * Plugin Name: Presensi QR Qode
 * Description: Sistem Absensi Siswa Berbasis QR Code
 * Version: 1.0.0
 * Author: Your Name
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

// Define plugin constants
define('PQQ_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('PQQ_PLUGIN_URL', plugin_dir_url(__FILE__));

// Create database tables on plugin activation
register_activation_hook(__FILE__, 'pqq_create_tables');

function pqq_create_tables() {
    global $wpdb;
    
    $charset_collate = $wpdb->get_charset_collate();
    
    // Students table
    $students_table = $wpdb->prefix . 'pqq_students';
    $sql_students = "CREATE TABLE $students_table (
        id mediumint(9) NOT NULL AUTO_INCREMENT,
        unique_id varchar(255) NOT NULL,
        nis varchar(50) NOT NULL,
        full_name varchar(255) NOT NULL,
        class_name varchar(100) NOT NULL,
        created_at datetime DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY unique_id (unique_id),
        UNIQUE KEY nis (nis)
    ) $charset_collate;";
    
    // Attendances table
    $attendances_table = $wpdb->prefix . 'pqq_attendances';
    $sql_attendances = "CREATE TABLE $attendances_table (
        id mediumint(9) NOT NULL AUTO_INCREMENT,
        student_id mediumint(9) NOT NULL,
        check_in_time datetime NULL,
        check_out_time datetime NULL,
        attendance_date date NOT NULL,
        status ENUM('Hadir', 'Izin', 'Sakit', 'Alpha') DEFAULT 'Hadir',
        PRIMARY KEY (id),
        KEY student_id (student_id),
        KEY attendance_date (attendance_date)
    ) $charset_collate;";
    
    // Users table
    $users_table = $wpdb->prefix . 'pqq_users';
    $sql_users = "CREATE TABLE $users_table (
        id mediumint(9) NOT NULL AUTO_INCREMENT,
        username varchar(100) NOT NULL,
        password_hash varchar(255) NOT NULL,
        role ENUM('admin', 'teacher') NOT NULL,
        created_at datetime DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY username (username)
    ) $charset_collate;";
    
    require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
    dbDelta($sql_students);
    dbDelta($sql_attendances);
    dbDelta($sql_users);
    
    // Create default admin user if not exists
    $admin_user = $wpdb->get_var("SELECT id FROM $users_table WHERE username = 'admin'");
    if (!$admin_user) {
        $password_hash = password_hash('admin123', PASSWORD_DEFAULT);
        $wpdb->insert(
            $users_table,
            array(
                'username' => 'admin',
                'password_hash' => $password_hash,
                'role' => 'admin'
            )
        );
    }
}

// Add admin menu
add_action('admin_menu', 'pqq_add_admin_menu');

function pqq_add_admin_menu() {
    add_menu_page(
        'Presensi QR Qode',
        'Presensi QR',
        'manage_options',
        'presensi-qr-qode',
        'pqq_admin_page',
        'dashicons-admin-users',
        30
    );
}

// Admin page content
function pqq_admin_page() {
    echo '<div class="wrap">';
    echo '<h1>Presensi QR Qode</h1>';
    echo '<p>Selamat datang di sistem absensi berbasis QR Code.</p>';
    echo '<p>Untuk mengakses aplikasi, kunjungi: <a href="' . PQQ_PLUGIN_URL . 'public/index.html" target="_blank">Aplikasi Presensi QR Qode</a></p>';
    echo '<p>Login dengan username: <strong>admin</strong> dan password: <strong>admin123</strong></p>';
    echo '</div>';
}

// Enqueue scripts and styles
add_action('wp_enqueue_scripts', 'pqq_enqueue_scripts');

function pqq_enqueue_scripts() {
    // This plugin doesn't need to enqueue scripts on frontend
}

// REST API endpoints
add_action('rest_api_init', 'pqq_register_routes');

function pqq_register_routes() {
    // Students routes
    register_rest_route('pqq/v1', '/students', array(
        'methods' => 'GET',
        'callback' => 'pqq_get_students',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('pqq/v1', '/students', array(
        'methods' => 'POST',
        'callback' => 'pqq_create_student',
        'permission_callback' => '__return_true',
    ));
    
    // Attendance routes
    register_rest_route('pqq/v1', '/attendance', array(
        'methods' => 'POST',
        'callback' => 'pqq_scan_attendance',
        'permission_callback' => '__return_true',
    ));
}

// API callback functions
function pqq_get_students($request) {
    global $wpdb;
    
    $table_name = $wpdb->prefix . 'pqq_students';
    $students = $wpdb->get_results("SELECT * FROM $table_name");
    
    return new WP_REST_Response($students, 200);
}

function pqq_create_student($request) {
    global $wpdb;
    
    $params = $request->get_json_params();
    $table_name = $wpdb->prefix . 'pqq_students';
    
    $result = $wpdb->insert(
        $table_name,
        array(
            'unique_id' => uniqid(),
            'nis' => $params['nis'],
            'full_name' => $params['full_name'],
            'class_name' => $params['class_name']
        )
    );
    
    if ($result) {
        return new WP_REST_Response(array('message' => 'Student created successfully'), 201);
    } else {
        return new WP_REST_Response(array('message' => 'Error creating student'), 500);
    }
}

function pqq_scan_attendance($request) {
    global $wpdb;
    
    $params = $request->get_json_params();
    $unique_id = $params['unique_id'];
    $type = $params['type']; // check_in or check_out
    
    // Find student
    $students_table = $wpdb->prefix . 'pqq_students';
    $student = $wpdb->get_row($wpdb->prepare("SELECT * FROM $students_table WHERE unique_id = %s", $unique_id));
    
    if (!$student) {
        return new WP_REST_Response(array('message' => 'Student not found'), 404);
    }
    
    // Check attendance record for today
    $attendances_table = $wpdb->prefix . 'pqq_attendances';
    $today = date('Y-m-d');
    $attendance = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM $attendances_table WHERE student_id = %d AND attendance_date = %s",
        $student->id,
        $today
    ));
    
    if ($type == 'check_in') {
        if ($attendance && $attendance->check_in_time) {
            return new WP_REST_Response(array('message' => 'Anda sudah absen masuk hari ini'), 400);
        }
        
        if (!$attendance) {
            // Create new attendance record
            $wpdb->insert(
                $attendances_table,
                array(
                    'student_id' => $student->id,
                    'attendance_date' => $today,
                    'check_in_time' => current_time('mysql')
                )
            );
        } else {
            // Update existing record
            $wpdb->update(
                $attendances_table,
                array('check_in_time' => current_time('mysql')),
                array('id' => $attendance->id)
            );
        }
        
        return new WP_REST_Response(array('message' => "Selamat Datang, {$student->full_name}"), 200);
    } else if ($type == 'check_out') {
        if (!$attendance || !$attendance->check_in_time) {
            return new WP_REST_Response(array('message' => 'Anda belum absen masuk'), 400);
        }
        
        if ($attendance->check_out_time) {
            return new WP_REST_Response(array('message' => 'Anda sudah absen pulang hari ini'), 400);
        }
        
        $wpdb->update(
            $attendances_table,
            array('check_out_time' => current_time('mysql')),
            array('id' => $attendance->id)
        );
        
        return new WP_REST_Response(array('message' => "Sampai Jumpa, {$student->full_name}"), 200);
    }
    
    return new WP_REST_Response(array('message' => 'Invalid type'), 400);
}