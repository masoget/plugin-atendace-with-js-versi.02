<?php
// Load WordPress environment
require_once('../../../wp-config.php');
require_once('../../../wp-admin/includes/upgrade.php');

global $wpdb;

// Table names
$settings_table = $wpdb->prefix . 'pqq_settings';

// Create settings table if it doesn't exist
function pqq_setup_create_settings_table() {
    global $wpdb;
    
    $charset_collate = $wpdb->get_charset_collate();
    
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
    
    dbDelta($sql_settings);
    
    // Insert default settings if they don't exist
    $default_settings = array(
        array('setting_name' => 'check_in_time', 'setting_value' => '07:00:00'),
        array('setting_name' => 'check_out_time', 'setting_value' => '15:00:00')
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
}

// Run settings table creation
pqq_setup_create_settings_table();

echo "Settings table created and default settings inserted.\n";
?>