# API Documentation

## Authentication

Semua endpoint yang memerlukan autentikasi harus menyertakan header `Authorization: Bearer <token>`.

### Login
```
POST /api/auth/login
```

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "message": "Login berhasil",
  "token": "jwt_token",
  "user": {
    "id": 1,
    "username": "admin",
    "role": "admin"
  }
}
```

### Get Current User
```
GET /api/auth/me
```

**Response:**
```json
{
  "user": {
    "id": 1,
    "username": "admin",
    "role": "admin"
  }
}
```

## Students

### Get All Students
```
GET /api/students
```

**Response:**
```json
{
  "students": [
    {
      "id": 1,
      "unique_id": "uuid-string",
      "nis": "S001",
      "full_name": "Ahmad Rifai",
      "class_name": "X-A",
      "created_at": "2023-01-01T00:00:00.000Z"
    }
  ]
}
```

### Get Student by ID
```
GET /api/students/:id
```

**Response:**
```json
{
  "student": {
    "id": 1,
    "unique_id": "uuid-string",
    "nis": "S001",
    "full_name": "Ahmad Rifai",
    "class_name": "X-A",
    "created_at": "2023-01-01T00:00:00.000Z"
  }
}
```

### Create Student
```
POST /api/students
```

**Request Body:**
```json
{
  "nis": "S006",
  "full_name": "Fajar Pratama",
  "class_name": "X-C"
}
```

**Response:**
```json
{
  "message": "Siswa berhasil ditambahkan",
  "student": {
    "id": 6,
    "unique_id": "generated-uuid",
    "nis": "S006",
    "full_name": "Fajar Pratama",
    "class_name": "X-C"
  }
}
```

### Update Student
```
PUT /api/students/:id
```

**Request Body:**
```json
{
  "nis": "S006",
  "full_name": "Fajar Pratama",
  "class_name": "X-B"
}
```

**Response:**
```json
{
  "message": "Data siswa berhasil diperbarui",
  "student": {
    "id": 6,
    "unique_id": "generated-uuid",
    "nis": "S006",
    "full_name": "Fajar Pratama",
    "class_name": "X-B"
  }
}
```

### Delete Student
```
DELETE /api/students/:id
```

**Response:**
```json
{
  "message": "Siswa berhasil dihapus"
}
```

### Generate QR Code
```
GET /api/students/:id/qrcode
```

**Response:**
```json
{
  "message": "QR Code berhasil dibuat",
  "qrCode": "data:image/png;base64,...",
  "student": {
    "id": 1,
    "nis": "S001",
    "full_name": "Ahmad Rifai",
    "class_name": "X-A",
    "unique_id": "uuid-string"
  }
}
```

## Attendance

### Scan QR Code
```
POST /api/attendance/scan
```

**Request Body:**
```json
{
  "unique_id": "uuid-string",
  "type": "check_in" // atau "check_out"
}
```

**Response (Check-in):**
```json
{
  "message": "Selamat Datang, Ahmad Rifai",
  "type": "check_in",
  "time": "2023-01-01T07:00:00.000Z"
}
```

**Response (Check-out):**
```json
{
  "message": "Sampai Jumpa, Ahmad Rifai",
  "type": "check_out",
  "time": "2023-01-01T15:00:00.000Z"
}
```

### Get Attendance Records
```
GET /api/attendance?startDate=2023-01-01&endDate=2023-01-31&className=X-A
```

**Query Parameters:**
- `startDate`: Tanggal mulai (format: YYYY-MM-DD)
- `endDate`: Tanggal akhir (format: YYYY-MM-DD)
- `className`: Nama kelas (opsional)

**Response:**
```json
{
  "attendanceRecords": [
    {
      "id": 1,
      "student_id": 1,
      "check_in_time": "2023-01-01T07:00:00.000Z",
      "check_out_time": "2023-01-01T15:00:00.000Z",
      "attendance_date": "2023-01-01",
      "status": "Hadir",
      "Student": {
        "full_name": "Ahmad Rifai",
        "nis": "S001",
        "class_name": "X-A"
      }
    }
  ]
}
```

### Correct Attendance
```
PUT /api/attendance/correct
```

**Request Body:**
```json
{
  "attendanceId": 1,
  "status": "Izin", // optional
  "checkInTime": "2023-01-01T07:00:00.000Z", // optional
  "checkOutTime": "2023-01-01T15:00:00.000Z" // optional
}
```

**Response:**
```json
{
  "message": "Data absensi berhasil diperbarui",
  "attendance": {
    "id": 1,
    "student_id": 1,
    "check_in_time": "2023-01-01T07:00:00.000Z",
    "check_out_time": "2023-01-01T15:00:00.000Z",
    "attendance_date": "2023-01-01",
    "status": "Izin"
  }
}
```

## Reports

### Generate Report
```
GET /api/reports?startDate=2023-01-01&endDate=2023-01-31&className=X-A
```

**Query Parameters:**
- `startDate`: Tanggal mulai (format: YYYY-MM-DD)
- `endDate`: Tanggal akhir (format: YYYY-MM-DD)
- `className`: Nama kelas (opsional)

**Response:**
```json
{
  "reportData": [
    {
      "Tanggal": "01/01/2023",
      "NIS": "S001",
      "Nama Siswa": "Ahmad Rifai",
      "Kelas": "X-A",
      "Jam Masuk": "07:00:00",
      "Jam Pulang": "15:00:00",
      "Durasi": "8j 0m",
      "Status": "Hadir"
    }
  ]
}
```

### Export to Excel
```
GET /api/reports/excel?startDate=2023-01-01&endDate=2023-01-31&className=X-A
```

**Query Parameters:**
- `startDate`: Tanggal mulai (format: YYYY-MM-DD)
- `endDate`: Tanggal akhir (format: YYYY-MM-DD)
- `className`: Nama kelas (opsional)

**Response:**
File Excel (.xlsx) yang dapat diunduh.