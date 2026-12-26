<?php
/**
 * Konfigurasi Database & Login Admin — Widget Semut Interaktif
 *
 * Cara pakai:
 * 1. Salin file ini menjadi `config.php` di folder `php/`.
 * 2. Sesuaikan kredensial MySQL dan ganti `admin_password` sebelum online.
 * 3. Jangan pernah mengunggah `php/config.php` ke repository GitHub publik.
 */

return array(
    // Pengaturan koneksi MySQL (PDO)
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'widget_semut',
    'db_user' => 'root',
    'db_pass' => '',

    // Zona waktu untuk jadwal tanggal mulai & selesai Pesan Admin
    'timezone' => 'Asia/Jakarta',

    // Password halaman php/admin.php
    // Untuk keamanan produksi, sangat disarankan memakai hash bcrypt dari:
    // php -r "echo password_hash('PasswordBaruAnda', PASSWORD_DEFAULT);"
    'admin_password' => 'semut123',
);
