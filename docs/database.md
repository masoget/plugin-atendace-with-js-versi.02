# Database Structure

## Overview

Sistem ini menggunakan 3 tabel utama dalam database WordPress:

1. `wp_pqq_students` - Menyimpan data siswa
2. `wp_pqq_attendances` - Menyimpan data absensi
3. `wp_pqq_users` - Menyimpan data pengguna admin/guru

> Catatan: Prefix `wp_` dapat berbeda tergantung konfigurasi WordPress Anda.

## Table: wp_pqq_students

### Description
Menyimpan data master siswa termasuk informasi pribadi dan ID unik untuk QR code.

### Structure
| Column | Type | Null | Key | Default | Extra |
|--------|------|------|-----|---------|-------|
| id | mediumint(9) | NO | PRI | NULL | auto_increment |
| unique_id | varchar(255) | NO | UNI | NULL | |
| nis | varchar(50) | NO | UNI | NULL | |
| full_name | varchar(255) | NO | | NULL | |
| class_name | varchar(100) | NO | | NULL | |
| created_at | datetime | YES | | CURRENT_TIMESTAMP | |

### Columns Detail
- **id**: Primary key otomatis
- **unique_id**: UUID unik untuk setiap siswa, digunakan dalam QR code
- **nis**: Nomor Induk Siswa, harus unik
- **full_name**: Nama lengkap siswa
- **class_name**: Nama kelas siswa
- **created_at**: Tanggal dan waktu pembuatan data

## Table: wp_pqq_attendances

### Description
Menyimpan catatan absensi harian siswa termasuk waktu masuk dan pulang.

### Structure
| Column | Type | Null | Key | Default | Extra |
|--------|------|------|-----|---------|-------|
| id | mediumint(9) | NO | PRI | NULL | auto_increment |
| student_id | mediumint(9) | NO | MUL | NULL | |
| check_in_time | datetime | YES | | NULL | |
| check_out_time | datetime | YES | | NULL | |
| attendance_date | date | NO | MUL | NULL | |
| status | enum('Hadir','Izin','Sakit','Alpha') | YES | | Hadir | |

### Columns Detail
- **id**: Primary key otomatis
- **student_id**: Foreign key ke tabel students.id
- **check_in_time**: Waktu absen masuk (NULL jika belum absen masuk)
- **check_out_time**: Waktu absen pulang (NULL jika belum absen pulang)
- **attendance_date**: Tanggal absensi
- **status**: Status kehadiran (Hadir, Izin, Sakit, Alpha)

### Constraints
- **Foreign Key**: student_id references wp_pqq_students(id)
- **Index**: student_id (untuk query JOIN)
- **Index**: attendance_date (untuk query filter tanggal)

## Table: wp_pqq_users

### Description
Menyimpan data pengguna sistem (admin dan guru) untuk autentikasi.

### Structure
| Column | Type | Null | Key | Default | Extra |
|--------|------|------|-----|---------|-------|
| id | mediumint(9) | NO | PRI | NULL | auto_increment |
| username | varchar(100) | NO | UNI | NULL | |
| password_hash | varchar(255) | NO | | NULL | |
| role | enum('admin','teacher') | NO | | NULL | |
| created_at | datetime | YES | | CURRENT_TIMESTAMP | |

### Columns Detail
- **id**: Primary key otomatis
- **username**: Username unik untuk login
- **password_hash**: Password yang sudah di-hash menggunakan bcrypt
- **role**: Peran pengguna (admin atau teacher)
- **created_at**: Tanggal dan waktu pembuatan akun

### Constraints
- **Unique**: username (tidak boleh ada username yang sama)

## Relationships

### Students ↔ Attendances
- **One-to-Many**: Satu siswa dapat memiliki banyak catatan absensi
- **Foreign Key**: wp_pqq_attendances.student_id → wp_pqq_students.id

## Sample Data

### Students
```sql
INSERT INTO wp_pqq_students (unique_id, nis, full_name, class_name) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'S001', 'Ahmad Rifai', 'X-A'),
('550e8400-e29b-41d4-a716-446655440001', 'S002', 'Budi Santoso', 'X-A'),
('550e8400-e29b-41d4-a716-446655440002', 'S003', 'Citra Dewi', 'X-B');
```

### Users
```sql
INSERT INTO wp_pqq_users (username, password_hash, role) VALUES
('admin', '$2y$10$example_hash', 'admin'),
('guru1', '$2y$10$example_hash', 'teacher');
```

## Queries

### Get student attendance for a date range
```sql
SELECT 
    s.nis,
    s.full_name,
    s.class_name,
    a.check_in_time,
    a.check_out_time,
    a.attendance_date,
    a.status
FROM wp_pqq_students s
JOIN wp_pqq_attendances a ON s.id = a.student_id
WHERE a.attendance_date BETWEEN '2023-01-01' AND '2023-01-31'
ORDER BY a.attendance_date, s.full_name;
```

### Get attendance summary by class
```sql
SELECT 
    s.class_name,
    COUNT(*) as total_students,
    SUM(CASE WHEN a.status = 'Hadir' THEN 1 ELSE 0 END) as hadir,
    SUM(CASE WHEN a.status = 'Izin' THEN 1 ELSE 0 END) as izin,
    SUM(CASE WHEN a.status = 'Sakit' THEN 1 ELSE 0 END) as sakit,
    SUM(CASE WHEN a.status = 'Alpha' THEN 1 ELSE 0 END) as alpha
FROM wp_pqq_students s
JOIN wp_pqq_attendances a ON s.id = a.student_id
WHERE a.attendance_date = '2023-01-01'
GROUP BY s.class_name;
```