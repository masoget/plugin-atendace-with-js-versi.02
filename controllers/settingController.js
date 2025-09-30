const Setting = require('../models/Setting');
const telegramService = require('../services/telegramService');

// Get all settings
exports.getAllSettings = async (req, res) => {
  try {
    const settings = await Setting.findAll();
    res.json({ settings });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get setting by name
exports.getSettingByName = async (req, res) => {
  try {
    const { name } = req.params;
    const setting = await Setting.findOne({ where: { setting_name: name } });
    
    if (!setting) {
      return res.status(404).json({ message: 'Setting not found' });
    }
    
    res.json({ setting });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update setting
exports.updateSetting = async (req, res) => {
  try {
    const { name } = req.params;
    const { setting_value } = req.body;
    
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
      await telegramService.initialize();
    }
    
    res.json({
      message: 'Setting updated successfully',
      setting
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get check-in and check-out times
exports.getAttendanceTimes = async (req, res) => {
  try {
    const checkInSetting = await Setting.findOne({ where: { setting_name: 'check_in_time' } });
    const checkOutSetting = await Setting.findOne({ where: { setting_name: 'check_out_time' } });
    
    res.json({
      check_in_time: checkInSetting ? checkInSetting.setting_value : '07:00:00',
      check_out_time: checkOutSetting ? checkOutSetting.setting_value : '15:00:00'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};