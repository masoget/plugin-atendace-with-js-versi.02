Rancangan Profesional: Sistem Absensi Siswa Berbasis QR Code
Dokumen ini menguraikan tahapan lengkap untuk merancang, membangun, dan menerapkan sistem absensi digital menggunakan QR Code untuk mencatat kehadiran (datang dan pulang) siswa, dengan output laporan terintegrasi dalam format Excel.
Daftar Isi
Prolog: Visi & Tujuan Sistem
Tahap 1: Analisis & Perancangan Sistem
1.1. Analisis Kebutuhan Pengguna (User Roles)
1.2. Alur Kerja Sistem (System Workflow)
1.3. Pemilihan Teknologi (Technology Stack)
1.4. Desain Basis Data (Database Schema)
1.5. Desain Arsitektur & API
Tahap 2: Pengembangan (Development)
2.1. Persiapan Lingkungan Kerja
2.2. Pengembangan Backend
2.3. Pengembangan Frontend
2.4. Integrasi Frontend & Backend
Tahap 3: Pengujian (Testing)
3.1. Pengujian Unit & Integrasi
3.2. User Acceptance Test (UAT)
Tahap 4: Penerapan (Deployment)
4.1. Persiapan Server
4.2. Proses Deployment
4.3. Pelatihan Pengguna
Tahap 5: Pemeliharaan & Iterasi
5.1. Monitoring & Backup
5.2. Rencana Pengembangan Lanjutan
1. Prolog: Visi & Tujuan Sistem
Visi: Menciptakan sistem absensi yang modern, akurat, efisien, dan paperless untuk institusi pendidikan.
Tujuan:
Efisiensi: Menggantikan proses absensi manual yang memakan waktu.
Akurasi: Mengurangi potensi kesalahan manusia dalam pencatatan waktu datang dan pulang.
Real-time: Menyediakan data kehadiran yang dapat diakses secara langsung oleh admin/guru.
Terintegrasi: Memudahkan pembuatan laporan kehadiran periodik dalam format Excel.
Tahap 1: Analisis & Perancangan Sistem
Langkah paling krusial untuk memastikan produk yang dibangun sesuai dengan kebutuhan.
1.1. Analisis Kebutuhan Pengguna (User Roles)
Sistem akan memiliki 3 peran utama:
Admin/Operator Sekolah:
Dapat mengelola data master (siswa, kelas).
Dapat mendaftarkan siswa baru dan men-generate QR Code unik untuk setiap siswa.
Memiliki akses penuh untuk melihat semua riwayat absensi.
Dapat men-generate dan mengunduh laporan absensi dalam format Excel berdasarkan rentang tanggal, kelas, atau per siswa.
Dapat melakukan koreksi manual jika terjadi kesalahan (misalnya siswa lupa scan).
Guru Piket/Wali Kelas:
Dapat melihat riwayat absensi siswa di kelas yang diajar.
Mungkin memiliki hak untuk mengunduh laporan absensi kelasnya.
Siswa:
Tidak memiliki akses login ke sistem.
Peran utamanya adalah memiliki Kartu Pelajar (atau kartu lain) yang tercetak QR Code unik miliknya untuk di-scan.
1.2. Alur Kerja Sistem (System Workflow)
Proses Awal (Setup):
Admin mendaftarkan data semua siswa ke dalam sistem (bisa melalui input manual atau import dari file Excel).
Sistem secara otomatis membuat sebuah ID unik (misal: UUID) untuk setiap siswa.
Admin men-generate QR Code berdasarkan ID unik tersebut. QR Code ini kemudian dicetak pada kartu identitas siswa.
Proses Absensi Harian (Datang):
Sebuah perangkat (tablet/HP dengan kamera) ditempatkan di gerbang sekolah yang membuka halaman pemindai (scanner).
Siswa datang, menunjukkan kartu QR Code-nya ke kamera.
Sistem memindai QR, mengambil ID unik siswa.
Sistem mengecek ke database:
Apakah siswa ini sudah scan masuk hari ini?
Jika belum, catat waktu_datang pada tanggal hari ini. Tampilkan pesan "Selamat Datang, [Nama Siswa]".
Jika sudah, tampilkan pesan "Anda sudah absen masuk hari ini".
Proses Absensi Harian (Pulang):
Prosesnya sama seperti saat datang.
Sistem mengecek ke database:
Apakah siswa ini sudah scan masuk hari ini?
Jika belum, tampilkan pesan "Anda belum absen masuk".
Jika sudah masuk tapi belum scan pulang, catat waktu_pulang. Tampilkan pesan "Sampai Jumpa, [Nama Siswa]".
Jika sudah scan pulang, tampilkan pesan "Anda sudah absen pulang hari ini".
Proses Laporan:
Admin/Guru login ke dashboard.
Memilih menu laporan.
Memilih filter (misal: Kelas X-A, periode 1-30 September).
Klik "Generate Excel".
Sistem akan mengambil data dari database, memformatnya, dan menghasilkan file .xlsx yang siap diunduh.
1.3. Pemilihan Teknologi (Technology Stack)
Pilihan teknologi yang seimbang antara kemudahan pengembangan, skalabilitas, dan biaya.
Frontend (Antarmuka Pengguna): HTML, CSS, JavaScript.
Framework (Opsional): Vue.js atau React.js untuk dashboard admin yang lebih interaktif.
Library QR Scanner: html5-qrcode (populer dan mudah diimplementasikan di browser).
Backend (Logika Server): Node.js dengan Express.js.
Alasan: Cepat, efisien untuk aplikasi I/O (Input/Output) seperti ini, dan berbasis JavaScript (bahasa yang sama dengan frontend).
Database (Basis Data): PostgreSQL atau MySQL.
Alasan: Terstruktur (relasional), handal untuk data transaksional, dan didukung secara luas.
Library Ekspor Excel: ExcelJS atau xlsx untuk Node.js.
Library Generate QR Code (Backend): qrcode.
1.4. Desain Basis Data (Database Schema)
Struktur tabel utama yang akan kita gunakan:
students (Tabel Siswa)
id (Primary Key, Auto Increment)
unique_id (VARCHAR, Unique - untuk QR Code, misal: UUID)
nis (VARCHAR, Unique - Nomor Induk Siswa)
full_name (VARCHAR)
class_name (VARCHAR)
created_at (TIMESTAMP)
attendances (Tabel Absensi)
id (Primary Key, Auto Increment)
student_id (Foreign Key ke students.id)
check_in_time (DATETIME, NULLABLE)
check_out_time (DATETIME, NULLABLE)
attendance_date (DATE)
status (ENUM: 'Hadir', 'Izin', 'Sakit', 'Alpha' - untuk koreksi manual)
users (Tabel Pengguna: Admin, Guru)
id (Primary Key, Auto Increment)
username (VARCHAR, Unique)
password_hash (VARCHAR - JANGAN SIMPAN PASSWORD SECARA LANGSUNG)
role (ENUM: 'admin', 'teacher')
1.5. Desain Arsitektur & API
Backend akan menyediakan API (Application Programming Interface) yang akan digunakan oleh Frontend.
POST /api/auth/login - Untuk login Admin/Guru.
GET /api/students - Mendapatkan daftar semua siswa.
POST /api/students - Menambahkan siswa baru.
GET /api/students/:id/qrcode - Generate QR code untuk siswa.
POST /api/attendance/scan - Endpoint utama yang di-hit oleh scanner. Body request berisi unique_id.
GET /api/reports/excel - Generate dan unduh laporan. Query params: ?startDate=...&endDate=...&className=...
Tahap 2: Pengembangan (Development)
Proses mengubah rancangan menjadi kode.
2.1. Persiapan Lingkungan Kerja
Install Node.js, NPM/Yarn.
Install Database (PostgreSQL/MySQL).
Setup project-project (backend & frontend) dan install semua library yang dibutuhkan.
Buat database dan tabel sesuai skema.
2.2. Pengembangan Backend
Buat koneksi ke database.
Implementasikan API untuk otentikasi (login, logout, proteksi route). Gunakan JWT (JSON Web Token).
Implementasikan CRUD (Create, Read, Update, Delete) untuk manajemen siswa.
Buat logika inti pada endpoint POST /api/attendance/scan. Ini adalah jantung dari aplikasi.
Buat logika untuk generate laporan Excel: query data, format (nama siswa, tanggal, jam masuk, jam pulang, total jam), lalu generate file.
2.3. Pengembangan Frontend
Buat halaman login.
Buat halaman scanner. Gunakan library html5-qrcode untuk mengakses kamera dan memproses hasil scan. Setelah scan berhasil, kirim unique_id ke API backend.
Buat Dashboard Admin:
Halaman manajemen siswa (tabel, tombol tambah/edit/hapus, tombol generate QR).
Halaman laporan (form filter tanggal & kelas, tombol download).
Tampilan riwayat absensi real-time.
2.4. Integrasi Frontend & Backend
Hubungkan semua aksi di frontend (klik tombol, submit form) ke endpoint API yang sesuai di backend.
Tangani response dari backend (sukses, error) dan tampilkan notifikasi yang user-friendly di antarmuka.
Tahap 3: Pengujian (Testing)
3.1. Pengujian Unit & Integrasi
Backend: Uji setiap fungsi dan endpoint API secara terisolasi untuk memastikan logika berjalan benar.
Frontend: Uji setiap komponen UI.
Integrasi: Uji alur kerja penuh: dari scan -> data masuk DB -> data tampil di dashboard -> data diekspor ke Excel.
3.2. User Acceptance Test (UAT)
Libatkan calon pengguna (Admin/Guru Piket).
Minta mereka mencoba semua fitur: mendaftarkan siswa, scan QR, dan download laporan.
Kumpulkan masukan dan perbaiki bug atau alur yang kurang intuitif. Skenario uji:
Bagaimana jika siswa scan masuk dua kali?
Bagaimana jika siswa lupa scan pulang?
Bagaimana jika koneksi internet di perangkat scanner terputus?
Tahap 4: Penerapan (Deployment)
4.1. Persiapan Server
Pilih layanan hosting:
Cloud VPS (Virtual Private Server): DigitalOcean, AWS EC2 (kontrol penuh, butuh keahlian teknis).
PaaS (Platform as a Service): Heroku, Vercel (lebih mudah, tapi mungkin lebih mahal).
Konfigurasi server: install Node.js, database, web server (Nginx).
4.2. Proses Deployment
Unggah kode backend dan frontend ke server.
Konfigurasi environment variables (koneksi DB, secret key, dll).
Jalankan aplikasi menggunakan process manager seperti PM2.
Arahkan domain/subdomain ke IP server dan pasang sertifikat SSL (HTTPS) - Penting untuk akses kamera.
4.3. Pelatihan Pengguna
Buat panduan singkat (PDF atau video).
Adakan sesi demo dan pelatihan untuk Admin/Guru yang akan mengoperasikan sistem.
Tahap 5: Pemeliharaan & Iterasi
5.1. Monitoring & Backup
Pantau penggunaan server dan log aplikasi untuk mendeteksi error.
Lakukan backup database secara rutin (harian/mingguan).
5.2. Rencana Pengembangan Lanjutan
Notifikasi: Kirim notifikasi ke orang tua via WhatsApp/Telegram saat anak masuk/pulang sekolah.
Dashboard Siswa/Orang Tua: Portal login untuk orang tua melihat rekap absensi anak.
Integrasi: Integrasi dengan sistem informasi akademik yang sudah ada.
PWA (Progressive Web App): Membuat aplikasi scanner bisa di-"install" di home screen perangkat.
Dokumen ini memberikan kerangka kerja yang solid. Setiap tahapan di atas dapat dipecah lagi menjadi tugas-tugas yang lebih kecil untuk manajemen proyek yang lebih baik. Selamat membangun!
