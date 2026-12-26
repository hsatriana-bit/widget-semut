# 🐜 Widget Semut Interaktif (Interactive Ant Widget)

Widget maskot semut mungil berbasis **Pure CSS + Vanilla JavaScript** yang berjalan santai di bagian bawah halaman web Anda — ringan, tanpa gambar/SVG eksternal, interaktif, dan dilengkapi panel **Pengaturan Pesan & Dialog (PHP + MySQL)** opsional.

## ✨ Fitur Utama

- **Anatomi Pure CSS:** Semut jantan cokelat & semut betina pink (lengkap dengan antena, mata berkedip, pipi merona, dan animasi 6 kaki) tanpa file gambar.
- **Kesabaran Klik (1–6x):** Klik berulang kali dalam 3 detik — ekspresi berubah bertahap hingga marah di klik ke-6, lari kabur keluar layar, lalu mengintip balik.
- **Klik Tahan (*Hold*):** Tahan semutnya untuk melihatnya menggeliat, protes, menendang-nendang, lalu melompat lega saat dilepaskan.
- **Angkat & Lempar (`interact.js`):** Seret semut ke udara dan lempar dengan fisika gravitasi + pantulan tepi layar (dilempar 3x berturut-turut bikin dia pusing & kabur!).
- **4 Adegan Acak Otomatis:**
  - 😴 **Tidur mendadak** (menguap → tertidur → kaget bangun).
  - 🍬 **Makan cemilan emoji** (`🍬 🍪 🍞 🧀 🍩`) yang juga bisa digeser/dilempar pengunjung untuk menjahili semutnya!
  - 🫣 **Malu-malu mengintip** dari tepi layar.
  - 🌸 **Kunjungan Semut Betina Pink** terjadwal rutin dengan antrean anti-hangus.
- **Deteksi Hadangan Mouse:** Arahkan kursor tepat di depan kepalanya saat berjalan — semut berhenti memeriksa lalu berbalik arah.
- **Shuffle Bag Anti-Kembar:** Seluruh kalimat sapaan & pengumuman dikocok merata seperti kartu sehingga tidak mengulang teks yang sama berturut-turut.
- **Ramah Layar HP:** Di layar kecil (`≤ 600px`), semut hanya mampir sesekali agar tidak mengganggu kenyamanan baca & scroll.
- **Panel Pengaturan Admin (Opsional PHP + MySQL):** Kelola pengumuman terjadwal (*tanggal mulai–selesai*) dan ubah kalimat di setiap adegan tanpa menyentuh kode animasi.

---

## 🚀 Cara Pakai 1: HTML Statis (Tanpa Database — 1 Menit)

Cocok untuk blog, landing page, portofolio, atau proyek statis.

Salin folder `dist/` ke proyek Anda, lalu tambahkan kode ini tepat sebelum `</body>`:

```html
<link rel="stylesheet" href="dist/ant-widget.css">
<script>
  window.ANT_WIDGET_CONFIG = {
    announcements: [
      'Selamat datang di website kami! 🐜',
      'Promo spesial minggu ini, cek menu di atas ya!'
    ]
  };
</script>
<script defer src="https://cdn.jsdelivr.net/npm/interactjs@1.10/dist/interact.min.js"></script>
<script defer src="dist/ant-widget.js"></script>
```

> Catatan: `interact.js` bersifat opsional untuk fitur seret/lempar semut & makanan. Jika tidak dimuat, seluruh animasi jalan, klik, tahan, makan, tidur, dan semut betina tetap berjalan normal.

---

## 🛠️ Cara Pakai 2: Versi Lengkap dengan Panel Pengaturan (PHP 7.4+ & MySQL)

1. Unggah seluruh folder (`dist/` dan `php/`) ke server PHP Anda, misalnya di `/widget-semut/`.
2. Buat database MySQL baru (misal `widget_semut`), lalu import **`php/schema.sql`** lewat phpMyAdmin.
3. Salin **`php/config.example.php`** menjadi **`php/config.php`**, lalu isi detail database dan ganti `admin_password`:
   ```php
   return array(
       'db_host'        => 'localhost',
       'db_port'        => 3306,
       'db_name'        => 'widget_semut',
       'db_user'        => 'root',
       'db_pass'        => '',
       'timezone'       => 'Asia/Jakarta',
       'admin_password' => 'GantiPasswordKuatAnda',
   );
   ```
4. Buka **`/widget-semut/php/admin.php`** di browser untuk mengelola **Pesan Admin** dan **Kalimat Semut**.
5. Tampilkan widget di halaman PHP Anda dengan menambahkan satu baris sebelum `</body>`:
   ```php
   <?php
   $ANT_WIDGET_BASE = '/widget-semut'; // sesuaikan path folder Anda
   include __DIR__ . '/widget-semut/php/widget.php';
   ?>
   ```

> **Integrasi Login Aplikasi Sendiri:** Jika web Anda sudah memiliki sistem login admin, cukup sesuaikan fungsi `semut_is_admin()` di `php/_common.php`.

---

## ⚙️ Opsi Konfigurasi (`window.ANT_WIDGET_CONFIG`)

| Opsi | Default | Keterangan |
| :--- | :--- | :--- |
| `apiUrl` | `''` | URL endpoint JSON (`php/api.php?action=public`) jika memakai backend PHP/MySQL |
| `announcements` | `[]` | Array pesan pengumuman lokal (teks atau objek `{ teks: '...' }`) |
| `lines` | `{}` | Objek kalimat kustom per konteks adegan (misal `{ santai: ['Halo!'] }`) |
| `greetIntervalSec` | `5` | Jeda sapaan normal dalam detik |
| `bubbleDurationMs` | `2000` | Lama tampil balon sapaan normal (ms) |
| `announceIntervalMs` | `20000` | Jeda minimal antar pengumuman admin (ms) |
| `femaleIntervalMs` | `90000` | Jeda kedatangan semut betina pink (ms) |
| `showHint` | `true` | Tampilkan teks petunjuk interaksi saat awal / hover |
| `hintText` | `'👆 Coba klik...'` | Teks petunjuk interaksi |
| `alwaysVisibleMobile` | `false` | Set `true` agar semut selalu tampil di layar HP (tidak keluar-masuk) |

### Kontrol via JavaScript (`window.AntWidget`)

```js
AntWidget.trigger('eat');     // 'eat' | 'sleep' | 'shy' | 'girl'
AntWidget.say('Halo dunia!', 3500);
AntWidget.setSpeech({ announcements: ['Pesan baru!'] });
AntWidget.reload();
```

---

## 🌐 Mengaktifkan Live Demo di GitHub Pages

File `index.html` di root repository sudah langsung berfungsi sebagai **Live Demo & Playground** tanpa PHP/MySQL:

1. Buka repository ini di GitHub → **Settings → Pages**.
2. Pada bagian **Build and deployment → Branch**, pilih **`main`** dan folder **`/ (root)`**, lalu klik **Save**.
3. Tunggu 1–2 menit, lalu buka link GitHub Pages Anda.

---

## 📄 Lisensi

Dirilis di bawah lisensi **MIT** — bebas digunakan, dimodifikasi, dan dibagikan untuk proyek pribadi maupun komersial.  
Fitur seret & lempar menggunakan [interact.js](https://interactjs.io/) (MIT License).
