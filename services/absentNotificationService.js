const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Setting = require('../models/Setting');
const telegramService = require('./telegramService');

class AbsentNotificationService {
  // Check for students who haven't checked in within the tolerance time
  static async checkForAbsentStudents() {
    try {
      console.log('Checking for absent students...');
      
      // Get the absent tolerance setting (how long to wait before marking as absent)
      const absentToleranceSetting = await Setting.findOne({ 
        where: { setting_name: 'absent_tolerance' } 
      });
      
      // Get check-in time setting
      const checkInTimeSetting = await Setting.findOne({ 
        where: { setting_name: 'check_in_time' } 
      });
      
      if (!absentToleranceSetting || !checkInTimeSetting) {
        console.error('Required settings not found');
        return;
      }
      
      // Parse the tolerance time (HH:MM:SS format)
      const [hours, minutes, seconds] = absentToleranceSetting.setting_value.split(':').map(Number);
      const toleranceMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
      
      // Get today's date
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Calculate the time after which students should be marked as absent
      const [checkInHours, checkInMinutes, checkInSeconds] = checkInTimeSetting.setting_value.split(':').map(Number);
      const checkInDateTime = new Date(today);
      checkInDateTime.setHours(checkInHours, checkInMinutes, checkInSeconds);
      const absentThresholdTime = new Date(checkInDateTime.getTime() + toleranceMs);
      
      // Only check if current time is past the threshold time
      if (new Date() < absentThresholdTime) {
        console.log('Not time to check for absent students yet');
        return;
      }
      
      // Get all students
      const students = await Student.findAll();
      
      // Check for students who haven't checked in today
      for (const student of students) {
        const existingAttendance = await Attendance.findOne({
          where: {
            student_id: student.id,
            attendance_date: today
          }
        });
        
        // If no attendance record exists for today, mark as absent
        if (!existingAttendance) {
          // Create absent record
          await Attendance.create({
            student_id: student.id,
            attendance_date: today,
            status: 'Alpha',
            check_in_time: null,
            check_out_time: null
          });
          
          console.log(`Marked student ${student.full_name} as absent`);
          
          // Send notification via Telegram if possible
          if (student.parent_phone) {
            try {
              const message = `Pengumuman Absensi\n\nNama: ${student.full_name}\nNIS: ${student.nis}\nTanggal: ${today.toLocaleDateString('id-ID')}\nStatus: Tidak Hadir (Alpha)\n\nOrang tua/wali siswa diharapkan untuk memberikan keterangan terkait ketidakhadiran siswa.`;
              
              await telegramService.sendMessageToPhone(student.parent_phone, message);
              
              console.log(`Sent absent notification to parent of ${student.full_name}`);
            } catch (telegramError) {
              console.error(`Failed to send Telegram notification to parent of ${student.full_name}:`, telegramError);
            }
          }
        }
      }
      
      console.log('Absent student checking completed');
    } catch (error) {
      console.error('Error in checkForAbsentStudents:', error);
    }
  }
  
  // Check for students who are late based on late tolerance
  static async checkForLateStudents() {
    try {
      console.log('Checking for late students...');
      
      // Get late tolerance setting
      const lateToleranceSetting = await Setting.findOne({ 
        where: { setting_name: 'late_tolerance' } 
      });
      
      // Get check-in time setting
      const checkInTimeSetting = await Setting.findOne({ 
        where: { setting_name: 'check_in_time' } 
      });
      
      if (!lateToleranceSetting || !checkInTimeSetting) {
        console.error('Required settings not found');
        return;
      }
      
      // Parse the tolerance time (HH:MM:SS format)
      const [hours, minutes, seconds] = lateToleranceSetting.setting_value.split(':').map(Number);
      const toleranceMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
      
      // Get today's date
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Calculate the latest acceptable check-in time 
      const [checkInHours, checkInMinutes, checkInSeconds] = checkInTimeSetting.setting_value.split(':').map(Number);
      const checkInDateTime = new Date(today);
      checkInDateTime.setHours(checkInHours, checkInMinutes, checkInSeconds);
      const lateThresholdTime = new Date(checkInDateTime.getTime() + toleranceMs);
      
      // Find all check-ins today that are after the late threshold
      const lateAttendances = await Attendance.findAll({
        where: {
          attendance_date: today,
          check_in_time: {
            [require('sequelize').Op.gte]: lateThresholdTime.toISOString().slice(0, 19).replace('T', ' ') // Format for MySQL datetime
          }
        },
        include: [Student]
      });
      
      for (const attendance of lateAttendances) {
        // Update status to include late information if needed
        // For now, we'll just log the late students
        console.log(`Late student: ${attendance.Student.full_name} checked in at: ${attendance.check_in_time}`);
      }
      
      console.log('Late student checking completed');
    } catch (error) {
      console.error('Error in checkForLateStudents:', error);
    }
  }
}

module.exports = AbsentNotificationService;