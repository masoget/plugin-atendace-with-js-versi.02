const { Op } = require('sequelize');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const XLSX = require('xlsx');

// Generate attendance report
exports.generateReport = async (req, res) => {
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
    
    // Format data for report
    const reportData = attendanceRecords.map(record => {
      const student = record.Student;
      const checkInTime = record.check_in_time ? new Date(record.check_in_time).toLocaleTimeString('id-ID') : '-';
      const checkOutTime = record.check_out_time ? new Date(record.check_out_time).toLocaleTimeString('id-ID') : '-';
      
      // Calculate duration
      let duration = '-';
      if (record.check_in_time && record.check_out_time) {
        const durationMs = new Date(record.check_out_time) - new Date(record.check_in_time);
        const hours = Math.floor(durationMs / (1000 * 60 * 60));
        const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
        duration = `${hours}j ${minutes}m`;
      }
      
      return {
        id: record.id, // Include the attendance record ID
        'Tanggal': new Date(record.attendance_date).toLocaleDateString('id-ID'),
        'NIS': student.nis,
        'Nama Siswa': student.full_name,
        'Kelas': student.class_name,
        'Jam Masuk': checkInTime,
        'Jam Pulang': checkOutTime,
        'Durasi': duration,
        'Status': record.status
      };
    });
    
    res.json({ reportData });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Export report to Excel
exports.exportToExcel = async (req, res) => {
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
    
    // Format data for Excel
    const excelData = attendanceRecords.map(record => {
      const student = record.Student;
      const checkInTime = record.check_in_time ? new Date(record.check_in_time).toLocaleTimeString('id-ID') : '-';
      const checkOutTime = record.check_out_time ? new Date(record.check_out_time).toLocaleTimeString('id-ID') : '-';
      
      // Calculate duration
      let duration = '-';
      if (record.check_in_time && record.check_out_time) {
        const durationMs = new Date(record.check_out_time) - new Date(record.check_in_time);
        const hours = Math.floor(durationMs / (1000 * 60 * 60));
        const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
        duration = `${hours}j ${minutes}m`;
      }
      
      return {
        'ID': record.id, // Include the attendance record ID
        'Tanggal': new Date(record.attendance_date).toLocaleDateString('id-ID'),
        'NIS': student.nis,
        'Nama Siswa': student.full_name,
        'Kelas': student.class_name,
        'Jam Masuk': checkInTime,
        'Jam Pulang': checkOutTime,
        'Durasi': duration,
        'Status': record.status
      };
    });
    
    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(excelData);
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan Absensi');
    
    // Generate buffer
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    // Set headers for download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=laporan-absensi.xlsx');
    
    // Send buffer
    res.send(buf);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Generate weekly attendance report for a specific student
exports.generateWeeklyReport = async (req, res) => {
  try {
    const { startDate, endDate, studentId } = req.query;
    
    // If no specific student is provided, get all students
    const whereConditions = {};
    const includeConditions = [{
      model: Student,
      attributes: ['id', 'unique_id', 'nis', 'full_name', 'class_name', 'parent_phone']
    }];
    
    // Filter by date range (required for weekly report)
    if (startDate && endDate) {
      whereConditions.attendance_date = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    } else {
      // Default to current week if no dates provided
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
      // Calculate Monday of current week (using Indonesia's week starting on Monday)
      const firstDayOfWeek = new Date(today);
      firstDayOfWeek.setDate(today.getDate() - ((dayOfWeek + 6) % 7)); // Adjust to make Monday = 0
      firstDayOfWeek.setHours(0, 0, 0, 0); // Normalize to start of day
      
      const lastDayOfWeek = new Date(firstDayOfWeek);
      lastDayOfWeek.setDate(firstDayOfWeek.getDate() + 6); // Sunday
      lastDayOfWeek.setHours(23, 59, 59, 999); // Normalize to end of day
      
      whereConditions.attendance_date = {
        [Op.between]: [firstDayOfWeek, lastDayOfWeek]
      };
    }
    
    // Filter by specific student if provided
    if (studentId) {
      whereConditions.student_id = studentId;
    }
    
    const attendanceRecords = await Attendance.findAll({
      where: whereConditions,
      include: includeConditions,
      order: [[Student, 'full_name', 'ASC'], ['attendance_date', 'ASC']]
    });
    
    // Group records by student
    const groupedByStudent = {};
    attendanceRecords.forEach(record => {
      const studentId = record.student_id;
      if (!groupedByStudent[studentId]) {
        groupedByStudent[studentId] = {
          student: record.Student,
          records: []
        };
      }
      
      const checkInTime = record.check_in_time ? new Date(record.check_in_time).toLocaleTimeString('id-ID') : '-';
      const checkOutTime = record.check_out_time ? new Date(record.check_out_time).toLocaleTimeString('id-ID') : '-';
      
      // Calculate duration
      let duration = '-';
      if (record.check_in_time && record.check_out_time) {
        const durationMs = new Date(record.check_out_time) - new Date(record.check_in_time);
        const hours = Math.floor(durationMs / (1000 * 60 * 60));
        const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
        duration = `${hours}j ${minutes}m`;
      }
      
      groupedByStudent[studentId].records.push({
        date: new Date(record.attendance_date).toLocaleDateString('id-ID'),
        checkIn: checkInTime,
        checkOut: checkOutTime,
        duration: duration,
        status: record.status
      });
    });
    
    // Prepare summary for each student
    const weeklyReport = [];
    for (const studentId in groupedByStudent) {
      const studentData = groupedByStudent[studentId];
      const records = studentData.records;
      
      // Calculate summary
      let totalHadir = 0;
      let totalIzin = 0;
      let totalSakit = 0;
      let totalAlpha = 0;
      let totalTerlambat = 0;
      
      records.forEach(record => {
        switch(record.status) {
          case 'Hadir': totalHadir++; break;
          case 'Izin': totalIzin++; break;
          case 'Sakit': totalSakit++; break;
          case 'Alpha': totalAlpha++; break;
        }
        
        // Count late arrivals (assuming check-in after 08:00 means late)
        if (record.checkIn !== '-' && record.checkIn > '08:00' && record.status === 'Hadir') {
          totalTerlambat++;
        }
      });
      
      weeklyReport.push({
        student: studentData.student,
        records: records,
        summary: {
          totalHadir,
          totalIzin, 
          totalSakit,
          totalAlpha,
          totalTerlambat,
          totalHari: records.length
        }
      });
    }
    
    res.json({ 
      weeklyReport,
      dateRange: {
        start: whereConditions.attendance_date[Op.between][0].toISOString(),
        end: whereConditions.attendance_date[Op.between][1].toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Send weekly report to specific student's parent via Telegram
exports.sendWeeklyReportToStudent = async (req, res) => {
  try {
    const { studentId, startDate, endDate } = req.body;
    
    if (!studentId) {
      return res.status(400).json({ message: 'Student ID is required' });
    }
    
    // Import telegram service
    const telegramService = require('../services/telegramService');
    
    // Get student data
    const Student = require('../models/Student');
    const Attendance = require('../models/Attendance');
    const { Op } = require('sequelize');
    
    const student = await Student.findByPk(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Build query conditions for weekly report
    const whereConditions = { student_id: studentId };
    const includeConditions = [{
      model: Student,
      attributes: ['id', 'unique_id', 'nis', 'full_name', 'class_name', 'parent_phone']
    }];
    
    // Filter by date range if provided
    if (startDate && endDate) {
      whereConditions.attendance_date = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    } else {
      // Default to current week if no dates provided
      const today = new Date();
      const firstDayOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 1)); // Monday
      const lastDayOfWeek = new Date(firstDayOfWeek);
      lastDayOfWeek.setDate(lastDayOfWeek.getDate() + 6); // Sunday
      
      whereConditions.attendance_date = {
        [Op.between]: [firstDayOfWeek, lastDayOfWeek]
      };
    }
    
    const attendanceRecords = await Attendance.findAll({
      where: whereConditions,
      include: includeConditions,
      order: [['attendance_date', 'ASC']]
    });
    
    // Process records to create weekly report format
    const records = [];
    let totalHadir = 0;
    let totalIzin = 0;
    let totalSakit = 0;
    let totalAlpha = 0;
    let totalTerlambat = 0;
    
    attendanceRecords.forEach(record => {
      const checkInTime = record.check_in_time ? new Date(record.check_in_time).toLocaleTimeString('id-ID') : '-';
      const checkOutTime = record.check_out_time ? new Date(record.check_out_time).toLocaleTimeString('id-ID') : '-';
      
      // Calculate duration
      let duration = '-';
      if (record.check_in_time && record.check_out_time) {
        const durationMs = new Date(record.check_out_time) - new Date(record.check_in_time);
        const hours = Math.floor(durationMs / (1000 * 60 * 60));
        const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
        duration = `${hours}j ${minutes}m`;
      }
      
      records.push({
        date: new Date(record.attendance_date).toLocaleDateString('id-ID'),
        checkIn: checkInTime,
        checkOut: checkOutTime,
        duration: duration,
        status: record.status
      });
      
      switch(record.status) {
        case 'Hadir': totalHadir++; break;
        case 'Izin': totalIzin++; break;
        case 'Sakit': totalSakit++; break;
        case 'Alpha': totalAlpha++; break;
      }
      
      // Count late arrivals (assuming check-in after 08:00 means late)
      if (checkInTime !== '-' && checkInTime > '08:00' && record.status === 'Hadir') {
        totalTerlambat++;
      }
    });
    
    // Prepare the report object
    const report = {
      student: student,
      records: records,
      summary: {
        totalHadir,
        totalIzin,
        totalSakit,
        totalAlpha,
        totalTerlambat,
        totalHari: records.length
      },
      dateRange: {
        start: whereConditions.attendance_date[Op.between][0].toISOString(),
        end: whereConditions.attendance_date[Op.between][1].toISOString()
      }
    };
    
    // Send report via Telegram
    const success = await telegramService.sendWeeklyReport(student, report);
    
    if (success) {
      res.json({
        message: 'Weekly report sent successfully',
        success: true
      });
    } else {
      res.status(500).json({
        message: 'Failed to send report via Telegram',
        success: false
      });
    }
  } catch (error) {
    console.error('Error sending weekly report:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};