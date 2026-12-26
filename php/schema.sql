-- =============================================================================
-- Widget Semut Interaktif — Struktur Tabel & Kalimat Bawaan (MySQL / MariaDB)
-- =============================================================================

CREATE TABLE IF NOT EXISTS `ant_widget_announcements` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `teks` VARCHAR(220) NOT NULL,
    `tanggal_mulai` DATE NULL DEFAULT NULL,
    `tanggal_selesai` DATE NULL DEFAULT NULL,
    `aktif` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_ant_ann_aktif_tgl` (`aktif`, `tanggal_mulai`, `tanggal_selesai`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ant_widget_lines` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `konteks` VARCHAR(40) NOT NULL,
    `teks` VARCHAR(220) NOT NULL,
    `aktif` TINYINT(1) NOT NULL DEFAULT 1,
    `urutan` INT NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_ant_lines_ctx` (`konteks`, `aktif`, `urutan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contoh Pesan Admin (bisa diubah/dihapus dari halaman php/admin.php)
INSERT INTO `ant_widget_announcements` (`teks`, `tanggal_mulai`, `tanggal_selesai`, `aktif`) VALUES
('Selamat datang! Coba klik, tahan, atau seret aku ya! 🐜', NULL, NULL, 1),
('Jangan lupa istirahat sebentar dan minum air putih! ☕', NULL, NULL, 1);

-- Kalimat Bawaan Semut per Konteks Adegan
INSERT INTO `ant_widget_lines` (`konteks`, `teks`, `aktif`, `urutan`) VALUES
('santai', 'Hai! 🐜', 1, 1),
('santai', 'Apa kabar hari ini? 😊', 1, 2),
('santai', 'Cari gula dulu ah~ 🍬', 1, 3),
('santai', 'Semangat terus ya! 💪', 1, 4),
('santai', 'Mondar-mandir patroli dulu~ 🚶', 1, 5),
('santai', 'Aku jaga halaman ini! 🛡️', 1, 6),
('klik_1', 'Eh, halo!', 1, 1),
('klik_1', 'Lho, ada yang nyolek!', 1, 2),
('klik_2', 'Hmm? Ada apa?', 1, 1),
('klik_2', 'Kenapa dicolek lagi nih?', 1, 2),
('klik_3', 'Kok dicolek terus sih?', 1, 1),
('klik_4', 'Udah dong, geli tau...', 1, 1),
('klik_5', 'Jangan ganggu aku lagi ya!', 1, 1),
('klik_6', 'IHH! AKU PERGI!', 1, 1),
('kabur_intip', 'Udah aman belum...?', 1, 1),
('tahan_awal', 'Hei... lepas dong!', 1, 1),
('tahan_lanjut', 'Sakit tau! Turunin!', 1, 1),
('tahan_lepas', 'Fiuh... akhirnya bebas!', 1, 1),
('tidur_menguap', 'Hoooaaam... ngantuk...', 1, 1),
('tidur_nyenyak', 'Zzz... 💤', 1, 1),
('tidur_bangun', 'Eh?! Aku nggak tidur kok!', 1, 1),
('makan_temu', 'Wah, rezeki nemu cemilan! 😋', 1, 1),
('makan_kunyah', 'Nyam... nyam... enak!', 1, 1),
('makan_selesai', 'Kenyang~ Makasih ya! ✨', 1, 1),
('makan_geser', 'Eh! Makananku kok jalan sendiri?! 😮', 1, 1),
('malu_intip', 'Masih ada orang nggak ya?', 1, 1),
('malu_kembali', 'Hehe... aku balik lagi.', 1, 1),
('betina_jantan_awal', 'Eh... siapa tuh? 🌸', 1, 1),
('betina_jantan_balas', 'E-eh... hai juga!', 1, 1),
('betina_jantan_akhir', 'Lho... udah pergi?', 1, 1),
('betina_sapa', 'Hai... 😊', 1, 1),
('betina_obrol', 'Aku cuma lewat sebentar~', 1, 1),
('betina_pamit', 'Dadaa~ 🌸', 1, 1),
('betina_kaget_angkat', 'Lho?! Mau dibawa ke mana?! 😮', 1, 1),
('betina_kaget_lempar', 'Lho, kok jatuh dari langit?! 😳', 1, 1),
('seret_angkat', 'Waaah! Turunin aku! 😵', 1, 1),
('seret_lempar', 'Woi, dikira bola apa?! 😵', 1, 1),
('seret_turun', 'Pelan-pelan dong naruhnya!', 1, 1),
('seret_marah', 'CUKUP! AKU PUSING! 😵', 1, 1),
('seret_ketemu_makan', 'Eh, langsung ketemu makanan! 😋', 1, 1),
('seret_ketemu_betina', 'E-eh... maaf jatuh di sini!', 1, 1);
