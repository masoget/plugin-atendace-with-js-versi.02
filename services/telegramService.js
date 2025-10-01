const TelegramBot = require('node-telegram-bot-api');
const Setting = require('../models/Setting');
const Student = require('../models/Student'); // Pastikan path ini benar

class TelegramService {
  constructor() {
    this.bot = null;
    this.token = null;
    this.chatId = null; // Untuk notifikasi ke admin
  }

  async initialize() {
    try {
      // Ambil pengaturan dari database
      const tokenSetting = await Setting.findOne({ where: { setting_name: 'telegram_token' } });
      const chatIdSetting = await Setting.findOne({ where: { setting_name: 'telegram_chat_id' } });
      
      // Lanjutkan hanya jika token bot tersedia
      if (tokenSetting && tokenSetting.setting_value) {
        this.token = tokenSetting.setting_value;
        this.chatId = chatIdSetting ? chatIdSetting.setting_value : null;
        
        // Inisialisasi bot tanpa polling otomatis untuk menghindari error aggregate
        this.bot = new TelegramBot(this.token, { polling: false });

        // Hentikan polling sebelumnya jika ada
        if (this.bot.isPolling()) {
          await this.bot.stopPolling();
        }

        // Mulai "mendengarkan" pesan yang masuk untuk pendaftaran
        this.listenForRegistration(); 
        
        // Setelah inisialisasi selesai, aktifkan polling dengan error handling
        try {
          await this.bot.startPolling({
            interval: 300,
            timeout: 10,
            params: {
              timeout: 10
            }
          });
          console.log('Telegram bot polling started successfully');
        } catch (pollingError) {
          console.error('Error starting Telegram polling:', pollingError);
        }
        
        return true;
      }
      
      console.log('Telegram bot not configured or disabled');
      return false;
    } catch (error) {
      console.error('Error initializing Telegram bot:', error);
      return false;
    }
  }

  // Method baru untuk menangani logika pendaftaran
  listenForRegistration() {
    if (!this.bot) return;

    // Menangani perintah /start
    this.bot.onText(/\/start/, (msg) => {
      const chatId = msg.chat.id;
      const welcomeMessage = `Selamat datang di layanan Notifikasi Absensi SMAN 1 Sekayam.\n\nUntuk menautkan akun Telegram Anda dengan data siswa, silakan masukkan *Nomor Induk Siswa (NIS)* putra/putri Anda.`;
      this.bot.sendMessage(chatId, welcomeMessage, { parse_mode: 'Markdown' });
    });

    // Menangani semua pesan teks yang bukan perintah
    this.bot.on('message', async (msg) => {
      const chatId = msg.chat.id;
      const text = msg.text;

      // Abaikan jika pesan adalah perintah (dimulai dengan '/')
      if (!text || text.startsWith('/')) {
        return;
      }

      // Cek apakah pesan berisi hanya angka (mengasumsikan itu adalah NIS)
      if (/^\d+$/.test(text)) {
        const nis = text;
        try {
          const student = await Student.findOne({ where: { nis: nis } });

          if (student) {
            // Simpan Chat ID ke kolom 'parent_phone'
            student.parent_phone = chatId.toString();
            await student.save();

            const successMessage = `✅ *Berhasil!*\n\nAkun Telegram Anda telah ditautkan dengan siswa:\n` +
                                 `*Nama:* ${student.full_name}\n` +
                                 `*Kelas:* ${student.class_name}\n\n` +
                                 `Anda akan menerima notifikasi absensi mulai sekarang.`;
            this.bot.sendMessage(chatId, successMessage, { parse_mode: 'Markdown' });
          } else {
            this.bot.sendMessage(chatId, `❌ Maaf, NIS "${nis}" tidak ditemukan. Mohon periksa kembali dan coba lagi.`);
          }
        } catch (error) {
          console.error(`Error processing NIS ${nis} from chat ${chatId}:`, error);
          this.bot.sendMessage(chatId, 'Terjadi kesalahan pada sistem. Silakan hubungi admin sekolah.');
        }
      } else {
        // Jika pesan bukan angka, berikan instruksi lagi
        this.bot.sendMessage(chatId, 'Format tidak dikenal. Mohon masukkan *hanya* Nomor Induk Siswa (NIS) putra/putri Anda.', { parse_mode: 'Markdown' });
      }
    });
  }

  // FUNGSI LAMA (TIDAK BERUBAH)
  async sendNotification(message) {
    try {
      if (this.bot && this.chatId) {
        await this.bot.sendMessage(this.chatId, message, { parse_mode: 'HTML' });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error sending Telegram notification:', error);
      return false;
    }
  }
  
  async sendAttendanceNotification(student, type, time) {
    if (!this.bot || !this.token) {
      console.log('Telegram bot not ready, skipping notification.');
      return false;
    }

    try {
      const formattedTime = new Date(time).toLocaleTimeString('id-ID', {
        hour: '2-digit', minute: '2-digit'
      });
      
      const message = type === 'check_in' 
        ? `✅ <b>ABSENSI MASUK</b>\n\n<b>Nama:</b> ${student.full_name}\n<b>NIS:</b> ${student.nis}\n<b>Kelas:</b> ${student.class_name}\n<b>Waktu:</b> ${formattedTime}`
        : `✅ <b>ABSENSI PULANG</b>\n\n<b>Nama:</b> ${student.full_name}\n<b>Kelas:</b> ${student.class_name}\n<b>Waktu:</b> ${formattedTime}`;

      // 1. Kirim ke Admin
      if (this.chatId) {
        try {
          await this.bot.sendMessage(this.chatId, message, { parse_mode: 'HTML' });
          console.log(`Notification sent successfully to admin (${this.chatId})`);
        } catch (adminError) {
          console.error(`Failed to send notification to admin (${this.chatId}):`, adminError.message);
        }
      }

      // 2. Kirim ke Orang Tua
      const parentChatId = student.parent_phone; 
      if (parentChatId) {
        try {
          await this.bot.sendMessage(parentChatId, message, { parse_mode: 'HTML' });
          console.log(`Notification sent successfully to parent (${parentChatId})`);
        } catch (parentError) {
          console.error(`Failed to send notification to parent (${parentChatId}):`, parentError.message);
        }
      }
      
      return true;
    } catch (error) {
      console.error('General error in sendAttendanceNotification:', error);
      return false;
    }
  }
  
  // Send weekly report to parent
  async sendWeeklyReport(student, weeklyReport) {
    if (!this.bot || !this.token) {
      console.log('Telegram bot not ready, skipping weekly report.');
      return false;
    }

    try {
      const parentChatId = student.parent_phone; 
      if (!parentChatId) {
        console.log(`No parent chat ID found for student ${student.full_name}`);
        return false;
      }
      
      // Format the weekly report message
      const summary = weeklyReport.summary;
      const records = weeklyReport.records;
      
      let message = `📊 <b>REKAPAN ABSENSI MINGGUAN</b>\n\n`;
      message += `<b>Nama:</b> ${student.full_name}\n`;
      message += `<b>Kelas:</b> ${student.class_name}\n`;
      message += `<b>Periode:</b> ${new Date(weeklyReport.dateRange.start).toLocaleDateString('id-ID')} - ${new Date(weeklyReport.dateRange.end).toLocaleDateString('id-ID')}\n\n`;
      
      message += `<b>Ringkasan:</b>\n`;
      message += `• Hadir: ${summary.totalHadir} hari\n`;
      message += `• Izin: ${summary.totalIzin} hari\n`;
      message += `• Sakit: ${summary.totalSakit} hari\n`;
      message += `• Alpha: ${summary.totalAlpha} hari\n`;
      message += `• Terlambat: ${summary.totalTerlambat} hari\n\n`;
      
      if (records && records.length > 0) {
        message += `<b>Detail Kehadiran:</b>\n`;
        for (const record of records) {
          message += `• ${record.date}: ${record.checkIn} - ${record.checkOut} (${record.status})\n`;
        }
      } else {
        message += `Tidak ada data kehadiran minggu ini.\n`;
      }
      
      message += `\n${records.length > 0 ? 'Terima kasih atas perhatian Bapak/Ibu.' : 'Mohon perhatian lebih terhadap kehadiran putra/putri Bapak/Ibu.'}`;

      await this.bot.sendMessage(parentChatId, message, { parse_mode: 'HTML' });
      console.log(`Weekly report sent successfully to parent (${parentChatId}) of student ${student.full_name}`);
      return true;
    } catch (error) {
      console.error('Error sending weekly report to parent:', error);
      return false;
    }
  }
  
  // Send weekly report to all parents with Telegram connected
  async sendWeeklyReportsToAll() {
    if (!this.bot || !this.token) {
      console.log('Telegram bot not ready, skipping weekly reports.');
      return false;
    }

    try {
      // Import the models
      const Student = require('../models/Student');
      const Attendance = require('../models/Attendance');
      const { Op } = require('sequelize');
      
      // Get all students with parent_phone (Telegram chat ID)
      const studentsWithTelegram = await Student.findAll({
        where: {
          parent_phone: { [Op.not]: null },
          parent_phone: { [Op.ne]: '' }
        }
      });
      
      let successCount = 0;
      let failCount = 0;
      
      // Calculate the current week's date range
      const today = new Date();
      const dayOfWeek = today.getDay();
      const firstDayOfWeek = new Date(today);
      firstDayOfWeek.setDate(today.getDate() - ((dayOfWeek + 6) % 7)); // Adjust to make Monday = 0
      firstDayOfWeek.setHours(0, 0, 0, 0); // Normalize to start of day
      
      const lastDayOfWeek = new Date(firstDayOfWeek);
      lastDayOfWeek.setDate(firstDayOfWeek.getDate() + 6); // Sunday
      lastDayOfWeek.setHours(23, 59, 59, 999); // Normalize to end of day
      
      for (const student of studentsWithTelegram) {
        try {
          // Get attendance records for this student in the current week
          const attendanceRecords = await Attendance.findAll({
            where: {
              student_id: student.id,
              attendance_date: {
                [Op.between]: [firstDayOfWeek, lastDayOfWeek]
              }
            },
            order: [['attendance_date', 'ASC']]
          });
          
          if (attendanceRecords.length > 0) {
            // Build weekly report for this student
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
                start: firstDayOfWeek.toISOString(),
                end: lastDayOfWeek.toISOString()
              }
            };
            
            const sent = await this.sendWeeklyReport(student, report);
            if (sent) {
              successCount++;
            } else {
              failCount++;
            }
          } else {
            // No attendance data for this student this week, but still send a message
            const parentChatId = student.parent_phone;
            
            const message = `📊 <b>REKAPAN ABSENSI MINGGUAN</b>\n\n` +
                            `<b>Nama:</b> ${student.full_name}\n` +
                            `<b>Kelas:</b> ${student.class_name}\n` +
                            `<b>Periode:</b> ${firstDayOfWeek.toLocaleDateString('id-ID')} - ${lastDayOfWeek.toLocaleDateString('id-ID')}\n\n` +
                            `Tidak ada data kehadiran minggu ini.\n` +
                            `Mohon perhatian lebih terhadap kehadiran putra/putri Bapak/Ibu.`;
            
            await this.bot.sendMessage(parentChatId, message, { parse_mode: 'HTML' });
            successCount++;
            console.log(`Weekly notification sent to parent (${parentChatId}) of student ${student.full_name} (no attendance this week)`);
          }
        } catch (error) {
          console.error(`Error sending weekly report to student ${student.full_name}:`, error);
          failCount++;
        }
      }
      
      console.log(`Weekly reports sent: ${successCount} successful, ${failCount} failed`);
      return { successCount, failCount };
    } catch (error) {
      console.error('Error in sendWeeklyReportsToAll:', error);
      return false;
    }
  }
}

module.exports = new TelegramService();