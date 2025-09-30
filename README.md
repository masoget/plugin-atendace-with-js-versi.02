# Sistem Absensi Siswa Berbasis QR Code

Sistem absensi digital menggunakan QR Code untuk mencatat kehadiran (datang dan pulang) siswa, dengan output laporan terintegrasi dalam format Excel.

## Fitur

1. **Autentikasi Pengguna**
   - Login untuk Admin/Operator dan Guru
   - Role-based access control

2. **Manajemen Data Siswa**
   - CRUD (Create, Read, Update, Delete) data siswa
   - Generate QR Code unik untuk setiap siswa
   - Import data siswa dari file Excel

3. **Sistem Absensi**
   - Scan QR Code untuk absen masuk dan pulang
   - Validasi waktu absen (tidak bisa absen dua kali)
   - Koreksi manual absensi

4. **Laporan**
   - Filter laporan berdasarkan tanggal dan kelas
   - Generate laporan dalam format Excel
   - Tampilan real-time data absensi

## Teknologi yang Digunakan

- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **ORM**: Sequelize
- **Frontend**: HTML, CSS, JavaScript
- **Library**:
  - html5-qrcode (untuk scanner QR)
  - qrcode (untuk generate QR Code)
  - xlsx (untuk export Excel)
  - bcryptjs (untuk hashing password)
  - jsonwebtoken (untuk autentikasi)

## Instalasi

1. **Clone repository**
   ```bash
   git clone <repository-url>
   cd presensi-qr-qode
   ```

2. **Instal dependensi**
   ```bash
   npm install
   ```

3. **Konfigurasi database**
   - Buat database MySQL
   - Update file `.env` dengan konfigurasi database Anda

4. **Jalankan migrasi database**
   ```bash
   # Sistem akan secara otomatis membuat tabel saat pertama kali dijalankan
   ```

5. **Jalankan aplikasi**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## Struktur Proyek

```
presensi-qr-qode/
├── config/
│   └── database.js          # Konfigurasi database
├── controllers/             # Controller untuk business logic
│   ├── authController.js    # Autentikasi user
│   ├── studentController.js # Manajemen siswa
│   ├── attendanceController.js # Sistem absensi
│   └── reportController.js  # Laporan
├── middleware/              # Middleware
│   └── auth.js             # Autentikasi dan otorisasi
├── models/                  # Model database
│   ├── Student.js          # Model siswa
│   ├── Attendance.js       # Model absensi
│   └── User.js             # Model user
├── routes/                  # Route API
│   ├── auth.js             # Route autentikasi
│   ├── students.js         # Route siswa
│   ├── attendance.js       # Route absensi
│   └── reports.js          # Route laporan
├── public/                  # File frontend
│   ├── index.html          # Halaman utama
│   ├── css/                # File CSS
│   └── js/                 # File JavaScript
├── .env                     # File konfigurasi environment
├── package.json             # Dependensi dan script
└── server.js               # Entry point aplikasi
```

## API Endpoints

### Autentikasi
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Siswa
- `GET /api/students` - Get all students
- `POST /api/students` - Create student
- `GET /api/students/:id` - Get student by ID
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student
- `GET /api/students/:id/qrcode` - Generate QR code for student

### Absensi
- `POST /api/attendance/scan` - Scan QR code for attendance
- `GET /api/attendance` - Get attendance records
- `PUT /api/attendance/correct` - Correct attendance manually

### Laporan
- `GET /api/reports` - Generate attendance report
- `GET /api/reports/excel` - Export report to Excel

## Penggunaan

1. **Setup Awal**
   - Admin mendaftarkan data semua siswa
   - Sistem secara otomatis membuat ID unik untuk setiap siswa
   - Admin meng-generate QR Code untuk setiap siswa

2. **Absensi Harian**
   - Siswa menunjukkan kartu QR Code ke kamera scanner
   - Sistem memindai QR dan mencatat waktu datang/pulang
   - Siswa mendapat notifikasi sesuai status absen

3. **Laporan**
   - Admin/Guru dapat melihat dan mengunduh laporan absensi
   - Laporan dapat difilter berdasarkan tanggal dan kelas
   - Laporan diekspor dalam format Excel

## Kontribusi

1. Fork repository
2. Buat branch fitur (`git checkout -b feature/AmazingFeature`)
3. Commit perubahan (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

## Lisensi

MIT License

## Kontak

Your Name - [@your_twitter](https://twitter.com/your_twitter) - your.email@example.com

Project Link: [https://github.com/yourusername/presensi-qr-qode](https://github.com/yourusername/presensi-qr-qode)