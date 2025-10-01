const Setting = require('../models/Setting');
const telegramService = require('../services/telegramService');

// Get all settings
exports.getAllSettings = async (req, res) => {
  try {
    console.log('Fetching all settings');
    const settings = await Setting.findAll();
    res.json({ settings });
  } catch (error) {
    console.error('Error in getAllSettings:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get setting by name
exports.getSettingByName = async (req, res) => {
  try {
    const { name } = req.params;
    console.log(`Fetching setting by name: ${name}`);
    const setting = await Setting.findOne({ where: { setting_name: name } });
    
    if (!setting) {
      return res.status(404).json({ message: 'Setting not found' });
    }
    
    res.json({ setting });
  } catch (error) {
    console.error(`Error in getSettingByName for ${name}:`, error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update setting
exports.updateSetting = async (req, res) => {
  try {
    const { name } = req.params;
    const { setting_value } = req.body;
    console.log(`Updating setting: ${name} with value: ${setting_value}`);
    
    // Validate input
    if (setting_value === undefined || setting_value === null || setting_value === '') {
      return res.status(400).json({ message: `Setting value is required for setting: ${name}` });
    }
    
    // Find or create setting
    const [setting, created] = await Setting.findOrCreate({
      where: { setting_name: name },
      defaults: { setting_name: name, setting_value }
    });
    
    // If setting already existed, update it
    if (!created) {
      setting.setting_value = setting_value;
      await setting.save();
    }
    
    // If this is a Telegram setting, reinitialize the service
    if (name === 'telegram_token' || name === 'telegram_chat_id') {
      try {
        await telegramService.initialize();
      } catch (telegramError) {
        console.error('Error reinitializing Telegram bot:', telegramError);
        // Don't fail the entire request if Telegram fails to initialize
      }
    }
    
    res.json({
      message: 'Setting updated successfully',
      setting
    });
  } catch (error) {
    console.error(`Error updating setting ${name}:`, error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get check-in and check-out times
exports.getAttendanceTimes = async (req, res) => {
  try {
    console.log('Fetching attendance times');
    const checkInSetting = await Setting.findOne({ where: { setting_name: 'check_in_time' } });
    const checkOutSetting = await Setting.findOne({ where: { setting_name: 'check_out_time' } });
    const lateToleranceSetting = await Setting.findOne({ where: { setting_name: 'late_tolerance' } });
    const absentToleranceSetting = await Setting.findOne({ where: { setting_name: 'absent_tolerance' } });
    
    res.json({
      check_in_time: checkInSetting ? checkInSetting.setting_value : '07:00:00',
      check_out_time: checkOutSetting ? checkOutSetting.setting_value : '15:00:00',
      late_tolerance: lateToleranceSetting ? lateToleranceSetting.setting_value : '00:15:00',
      absent_tolerance: absentToleranceSetting ? absentToleranceSetting.setting_value : '01:00:00'
    });
  } catch (error) {
    console.error('Error in getAttendanceTimes:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get school identity settings
exports.getSchoolIdentity = async (req, res) => {
  try {
    console.log('Fetching school identity settings');
    const identityKeys = [
      'school_name',
      'school_address',
      'school_npsn',
      'school_email',
      'school_website',
      'school_phone'
    ];
    
    const schoolIdentity = {};
    
    for (const key of identityKeys) {
      const setting = await Setting.findOne({ where: { setting_name: key } });
      schoolIdentity[key] = setting ? setting.setting_value : '';
    }
    
    res.json({ schoolIdentity });
  } catch (error) {
    console.error('Error getting school identity:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update school identity settings
exports.updateSchoolIdentity = async (req, res) => {
  try {
    console.log('Updating school identity settings:', req.body);
    // Ensure req.body exists
    if (!req.body) {
      return res.status(400).json({ message: 'Request body is required' });
    }

    const { 
      school_name, 
      school_address, 
      school_npsn, 
      school_email, 
      school_website, 
      school_phone 
    } = req.body;
    
    // Update each setting individually
    const settings = [
      { name: 'school_name', value: school_name },
      { name: 'school_address', value: school_address },
      { name: 'school_npsn', value: school_npsn },
      { name: 'school_email', value: school_email },
      { name: 'school_website', value: school_website },
      { name: 'school_phone', value: school_phone }
    ];
    
    for (const setting of settings) {
      try {
        // Only process if value is provided
        if (setting.value !== undefined && setting.value !== null) {
          // Convert to string and ensure it's not undefined
          const value = setting.value !== undefined ? String(setting.value) : '';
          
          // Check if setting exists
          let existingSetting = await Setting.findOne({ 
            where: { setting_name: setting.name } 
          });
          
          if (existingSetting) {
            // Update existing setting
            existingSetting.setting_value = value;
            await existingSetting.save();
          } else {
            // Create new setting
            await Setting.create({
              setting_name: setting.name,
              setting_value: value
            });
          }
          console.log(`Successfully updated setting ${setting.name}`);
        }
      } catch (innerError) {
        console.error(`Error processing setting ${setting.name}:`, innerError);
        // Continue with other settings instead of failing completely
        continue;
      }
    }
    
    res.json({ message: 'Identitas sekolah berhasil diperbarui' });
  } catch (error) {
    console.error('Error updating school identity:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};