<?php
// Load WordPress environment
require_once('../../../wp-config.php');
require_once('../../../wp-admin/includes/upgrade.php');

global $wpdb;

// Table names
$settings_table = $wpdb->prefix . 'pqq_settings';

// Check if settings table exists and create if it doesn't exist
function pqq_verify_settings_table() {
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
    
    // Check if table exists
    $table_exists = $wpdb->get_var("SHOW TABLES LIKE '$settings_table'");
    
    if ($table_exists) {
        echo "Table $settings_table exists.\n";
        
        // Check table structure
        $columns = $wpdb->get_results("DESCRIBE $settings_table");
        echo "Table structure:\n";
        foreach ($columns as $column) {
            echo "- {$column->Field} {$column->Type} " . ($column->Null === 'NO' ? 'NOT NULL' : 'NULL') . " " . ($column->Key ? $column->Key : '') . ($column->Extra ? ' ' . $column->Extra : '') . "\n";
        }
        
        // Count settings
        $count = $wpdb->get_var("SELECT COUNT(*) FROM $settings_table");
        echo "Number of settings in table: $count\n";
        
        // Show all settings
        $settings = $wpdb->get_results("SELECT * FROM $settings_table");
        if (!empty($settings)) {
            echo "Settings in table:\n";
            foreach ($settings as $setting) {
                echo "- ID: {$setting->id}, Name: {$setting->setting_name}, Value: {$setting->setting_value}\n";
            }
        } else {
            echo "No settings found in table.\n";
        }
    } else {
        echo "Table $settings_table does not exist. Error: " . $wpdb->last_error . "\n";
    }
}

// Run verification
pqq_verify_settings_table();

echo "Verification completed.\n";
?>