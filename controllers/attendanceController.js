const { Op } = require('sequelize');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Setting = require('../models/Setting');
const telegramService = require('../services/telegramService');

// Scan QR Code for attendance
exports.scanQRCode = async (req, res) => {
  try {
    const { unique_id, type } = req.body; // type: 'check_in' or 'check_out'
    
    // Validate scan type
    if (!['check_in', 'check_out'].includes(type)) {
      return res.status(400).json({ 
        message: 'Tipe scan tidak valid',
        notification: {
          type: 'error',
          title: 'Error',
          message: 'Tipe scan tidak valid. Pilih "Absen Masuk" atau "Absen Pulang".',
          duration: 3000
        }
      });
    }
    
    // Find student by unique_id
    const student = await Student.findOne({ where: { unique_id } });
    if (!student) {
      return res.status(404).json({ 
        message: 'Siswa tidak ditemukan',
        notification: {
          type: 'error',
          title: 'Error',
          message: 'Siswa tidak ditemukan. QR Code tidak valid.',
          duration: 3000
        }
      });
    }
    
    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Find or create attendance record for today
    let attendance = await Attendance.findOne({
      where: {
        student_id: student.id,
        attendance_date: today
      }
    });
    
    if (!attendance) {
      attendance = await Attendance.create({
        student_id: student.id,
        attendance_date: today,
        status: 'Hadir'
      });
    }
    
    // Handle check-in
    if (type === 'check_in') {
      if (attendance.check_in_time) {
        return res.status(400).json({ 
          message: 'Anda sudah absen masuk hari ini',
          notification: {
            type: 'info',
            title: 'Info',
            message: 'Anda sudah absen masuk hari ini',
            duration: 3000
          }
        });
      }
      
      attendance.check_in_time = new Date();
      await attendance.save();
      
      // Send Telegram notification if configured
      const telegramSent = await telegramService.sendAttendanceNotification(
        student, 
        'check_in', 
        attendance.check_in_time
      );
      
      return res.json({
        message: `Selamat Datang, ${student.full_name}`,
        type: 'check_in',
        time: attendance.check_in_time,
        notification: {
          type: 'success',
          title: 'Absen Masuk',
          message: `Selamat Datang, ${student.full_name}`,
          duration: 3000,
          telegramSent: telegramSent
        }
      });
    }
    
    // Handle check-out
    if (type === 'check_out') {
      if (!attendance.check_in_time) {
        return res.status(400).json({ 
          message: 'Anda belum absen masuk',
          notification: {
            type: 'error',
            title: 'Error',
            message: 'Anda belum absen masuk. Silakan absen masuk terlebih dahulu.',
            duration: 3000
          }
        });
      }
      
      if (attendance.check_out_time) {
        return res.status(400).json({ 
          message: 'Anda sudah absen pulang hari ini',
          notification: {
            type: 'info',
            title: 'Info',
            message: 'Anda sudah absen pulang hari ini',
            duration: 3000
          }
        });
      }
      
      attendance.check_out_time = new Date();
      await attendance.save();
      
      // Send Telegram notification if configured
      const telegramSent = await telegramService.sendAttendanceNotification(
        student, 
        'check_out', 
        attendance.check_out_time
      );
      
      return res.json({
        message: `Sampai Jumpa, ${student.full_name}`,
        type: 'check_out',
        time: attendance.check_out_time,
        notification: {
          type: 'success',
          title: 'Absen Pulang',
          message: `Sampai Jumpa, ${student.full_name}`,
          duration: 3000,
          telegramSent: telegramSent
        }
      });
    }
    
    res.status(400).json({ 
      message: 'Tipe absen tidak valid',
      notification: {
        type: 'error',
        title: 'Error',
        message: 'Tipe absen tidak valid',
        duration: 3000
      }
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      notification: {
        type: 'error',
        title: 'Error Server',
        message: 'Terjadi kesalahan pada server. Silakan coba lagi.',
        duration: 3000
      }
    });
  }
};

// Get attendance records
exports.getAttendanceRecords = async (req, res) => {
  try {
    const { startDate, endDate, className } = req.query;
    
    // Build query conditions
    const whereConditions = {};
    const includeConditions = [{
      model: Student,
      attributes: ['full_name', 'nis', 'class_name']
    }];
    
    // Filter by date range
    if (startDate && endDate) {
      whereConditions.attendance_date = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }
    
    // Filter by class
    if (className) {
      includeConditions[0].where = {
        class_name: className
      };
    }
    
    const attendanceRecords = await Attendance.findAll({
      where: whereConditions,
      include: includeConditions,
      order: [['attendance_date', 'DESC'], [Student, 'full_name', 'ASC']]
    });
    
    res.json({ attendanceRecords });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Manual attendance correction
exports.correctAttendance = async (req, res) => {
  try {
    const { attendanceId, status, checkInTime, checkOutTime } = req.body;
    
    const attendance = await Attendance.findByPk(attendanceId);
    if (!attendance) {
      return res.status(404).json({ message: 'Data absensi tidak ditemukan' });
    }
    
    // Update attendance
    if (status) attendance.status = status;
    if (checkInTime) attendance.check_in_time = new Date(checkInTime);
    if (checkOutTime) attendance.check_out_time = new Date(checkOutTime);
    
    await attendance.save();
    
    res.json({
      message: 'Data absensi berhasil diperbarui',
      attendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get attendance record by ID
exports.getAttendanceById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const attendance = await Attendance.findByPk(id, {
      include: [{
        model: Student,
        attributes: ['id', 'unique_id', 'nis', 'full_name', 'class_name', 'parent_phone']
      }]
    });
    
    if (!attendance) {
      return res.status(404).json({ message: 'Data absensi tidak ditemukan' });
    }
    
    res.json({
      attendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete attendance record
exports.deleteAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    
    const attendance = await Attendance.findByPk(id);
    if (!attendance) {
      return res.status(404).json({ message: 'Data absensi tidak ditemukan' });
    }
    
    await attendance.destroy();
    
    res.json({
      message: 'Data absensi berhasil dihapus'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};