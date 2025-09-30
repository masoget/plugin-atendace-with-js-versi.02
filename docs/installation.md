# Cara Menjalankan Proyek

## Prasyarat

1. **Node.js** (versi 14 atau lebih baru)
2. **MySQL** database
3. **WordPress** sudah terinstal
4. **NPM** atau **Yarn** package manager

## Instalasi

1. **Clone atau download repository**

2. **Instal dependensi**
   ```bash
   cd presensi-qr-qode
   npm install
   ```

3. **Konfigurasi database**
   - Pastikan database MySQL sudah berjalan
   - Update file `.env` dengan konfigurasi database Anda:
     ```
     DB_HOST=localhost
     DB_USER=root
     DB_PASSWORD=
     DB_NAME=wordpress
     WP_PREFIX=wp_
     PORT=3000
     JWT_SECRET=your_jwt_secret_key_here
     ```

4. **Setup database**
   ```bash
   node setup.js
   ```
   Ini akan membuat tabel yang diperlukan dan menambahkan data contoh.

5. **Aktifkan plugin di WordPress**
   - Buka dashboard WordPress
   - Pergi ke Plugins > Installed Plugins
   - Aktifkan plugin "Presensi QR Qode"

6. **Jalankan server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## Mengakses Aplikasi

1. **Frontend**: Buka browser dan akses `http://localhost:3000`
2. **Backend API**: API dapat diakses di `http://localhost:3000/api`
3. **WordPress Dashboard**: Akses melalui dashboard WordPress Anda

## Login Default

- **Username**: admin
- **Password**: admin123

## Struktur Port

- **Port 80/443**: WordPress (melalui web server Apache/Nginx)
- **Port 3000**: Aplikasi Node.js (API dan frontend)

## Pengembangan

### Menjalankan dalam mode development
```bash
npm run dev
```
Ini akan menjalankan server dengan nodemon yang akan merestart server otomatis saat ada perubahan kode.

### Menjalankan test
```bash
npm test
```

### Build untuk production
```bash
npm run build
```

## Integrasi WordPress

Plugin ini terintegrasi dengan WordPress melalui:

1. **Custom Database Tables**: Membuat tabel tambahan dalam database WordPress
2. **REST API**: Menyediakan endpoint API yang dapat diakses dari WordPress
3. **Admin Menu**: Menambahkan menu di dashboard WordPress

## Troubleshooting

### Masalah koneksi database
- Pastikan database MySQL berjalan
- Periksa kembali konfigurasi di file `.env`
- Pastikan user database memiliki hak akses yang cukup

### Masalah port
- Pastikan port 3000 tidak digunakan oleh aplikasi lain
- Jika perlu, ubah port di file `.env`

### Masalah QR Code scanner
- Pastikan kamera berfungsi dengan baik
- Berikan izin kamera kepada browser
- Gunakan HTTPS jika memungkinkan (beberapa browser membatasi akses kamera di HTTP)

## Keamanan

1. **Password**: Disimpan dengan hashing bcrypt
2. **JWT**: Digunakan untuk autentikasi API
3. **Role-based Access**: Admin dan teacher memiliki akses yang berbeda
4. **Input Validation**: Semua input divalidasi sebelum diproses

## Backup dan Maintenance

1. **Backup Database**: Lakukan backup rutin database WordPress
2. **Log Monitoring**: Periksa log aplikasi secara berkala
3. **Update Dependencies**: Perbarui package secara berkala untuk keamanan