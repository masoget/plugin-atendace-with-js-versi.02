<?php
// Script untuk menyiapkan database dengan data contoh

// Load WordPress environment
require_once('../../../wp-config.php');
require_once('../../../wp-admin/includes/upgrade.php');

global $wpdb;

// Table names
$students_table = $wpdb->prefix . 'pqq_students';
$attendances_table = $wpdb->prefix . 'pqq_attendances';
$users_table = $wpdb->prefix . 'pqq_users';
$settings_table = $wpdb->prefix . 'pqq_settings';

// Create tables if they don't exist
function pqq_setup_create_tables() {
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
        parent_phone varchar(20) NULL,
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
    
    // Settings table
    $settings_table = $wpdb->prefix . 'pqq_settings';
    $sql_settings = "CREATE TABLE $settings_table (
        id mediumint(9) NOT NULL AUTO_INCREMENT,
        setting_name varchar(100) NOT NULL,
        setting_value varchar(255) NOT NULL,
        created_at datetime DEFAULT CURRENT_TIMESTAMP,
        updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY setting_name (setting_name)
    ) $charset_collate;";
    
    dbDelta($sql_students);
    dbDelta($sql_attendances);
    dbDelta($sql_users);
    dbDelta($sql_settings);
}

// Insert sample data
function pqq_setup_insert_sample_data() {
    global $wpdb;
    
    $students_table = $wpdb->prefix . 'pqq_students';
    $users_table = $wpdb->prefix . 'pqq_users';
    $settings_table = $wpdb->prefix . 'pqq_settings';
    
    // Check if sample data already exists
    $student_count = $wpdb->get_var("SELECT COUNT(*) FROM $students_table");
    $user_count = $wpdb->get_var("SELECT COUNT(*) FROM $users_table WHERE username = 'admin'");
    
    if ($student_count == 0) {
        // Insert sample students
        $sample_students = array(
            array('S001', 'Ahmad Rifai', 'X-A', '6281234567890'),
            array('S002', 'Budi Santoso', 'X-A', '6281234567891'),
            array('S003', 'Citra Dewi', 'X-B', '6281234567892'),
            array('S004', 'Dedy Kurniawan', 'X-B', '6281234567893'),
            array('S005', 'Eka Putri', 'XI-A', '6281234567894')
        );
        
        foreach ($sample_students as $student) {
            $wpdb->insert(
                $students_table,
                array(
                    'unique_id' => uniqid(),
                    'nis' => $student[0],
                    'full_name' => $student[1],
                    'class_name' => $student[2],
                    'parent_phone' => $student[3]
                )
            );
        }
        
        echo "Sample students inserted.\n";
    }
    
    if ($user_count == 0) {
        // Insert default admin user
        $password_hash = password_hash('admin123', PASSWORD_DEFAULT);
        $wpdb->insert(
            $users_table,
            array(
                'username' => 'admin',
                'password_hash' => $password_hash,
                'role' => 'admin'
            )
        );
        
        echo "Default admin user created (username: admin, password: admin123).\n";
    }
    
    // Insert default settings
    $default_settings = array(
        array('setting_name' => 'check_in_time', 'setting_value' => '07:00:00'),
        array('setting_name' => 'check_out_time', 'setting_value' => '15:00:00'),
        array('setting_name' => 'telegram_token', 'setting_value' => ''),
        array('setting_name' => 'telegram_chat_id', 'setting_value' => ''),
        array('setting_name' => 'school_name', 'setting_value' => 'SMAN 1 Sekayam'),
        array('setting_name' => 'school_address', 'setting_value' => 'Jl. Merdeka No. 1, Sekayam, Kabupaten Sanggau'),
        array('setting_name' => 'school_npsn', 'setting_value' => '10101010'),
        array('setting_name' => 'school_email', 'setting_value' => 'info@sekolah.sch.id'),
        array('setting_name' => 'school_website', 'setting_value' => 'https://sekolah.sch.id'),
        array('setting_name' => 'school_phone', 'setting_value' => '0564-123456')
    );
    
    foreach ($default_settings as $setting) {
        $existing = $wpdb->get_var($wpdb->prepare(
            "SELECT id FROM $settings_table WHERE setting_name = %s",
            $setting['setting_name']
        ));
        
        if (!$existing) {
            $wpdb->insert(
                $settings_table,
                array(
                    'setting_name' => $setting['setting_name'],
                    'setting_value' => $setting['setting_value']
                )
            );
        }
    }
    
    echo "Default settings inserted.\n";
}

// Run setup
pqq_setup_create_tables();
pqq_setup_insert_sample_data();

echo "Setup completed successfully!\n";
?>