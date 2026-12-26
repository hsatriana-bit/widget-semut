<?php
/**
 * Widget Semut Interaktif — Helper Bersama (PHP 7.4+ | PDO | Tanpa Framework)
 */
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

function semut_config_path() {
    return __DIR__ . '/config.php';
}

function semut_config_exists() {
    return is_file(semut_config_path());
}

function semut_get_config() {
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    if (!semut_config_exists()) {
        return array();
    }
    $loaded = require semut_config_path();
    $cfg = is_array($loaded) ? $loaded : array();
    return $cfg;
}

function semut_get_pdo() {
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $cfg = semut_get_config();
    if (empty($cfg['db_name'])) {
        throw new RuntimeException('File php/config.php belum disiapkan. Salin php/config.example.php menjadi php/config.php.');
    }

    $host = (string)($cfg['db_host'] ?? 'localhost');
    $port = (int)($cfg['db_port'] ?? 3306);
    $name = (string)($cfg['db_name'] ?? '');
    $user = (string)($cfg['db_user'] ?? 'root');
    $pass = (string)($cfg['db_pass'] ?? '');

    $dsn = 'mysql:host=' . $host . ';port=' . $port . ';dbname=' . $name . ';charset=utf8mb4';
    $pdo = new PDO($dsn, $user, $pass, array(
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ));
    return $pdo;
}

/**
 * Cek status admin.
 * Jika ingin menyambungkan ke sistem login aplikasi Anda sendiri,
 * cukup ubah kondisi return di fungsi ini (misal: return ($_SESSION['role'] ?? '') === 'admin';).
 */
function semut_is_admin() {
    return !empty($_SESSION['ant_widget_admin']);
}

function semut_verify_admin_password($inputPassword) {
    $cfg = semut_get_config();
    $stored = (string)($cfg['admin_password'] ?? '');
    if ($stored === '' || $inputPassword === '') return false;

    // Mendukung hash password_hash() (bcrypt/argon2) maupun teks biasa untuk uji lokal
    if (preg_match('/^\$(2[aby]|argon2)/', $stored)) {
        return password_verify((string)$inputPassword, $stored);
    }
    return hash_equals($stored, (string)$inputPassword);
}

function semut_h($value) {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

function semut_contexts() {
    return array(
        'santai'              => 'Sapaan santai',
        'klik_1'              => 'Klik pertama',
        'klik_2'              => 'Klik kedua',
        'klik_3'              => 'Klik ketiga',
        'klik_4'              => 'Klik keempat',
        'klik_5'              => 'Klik kelima',
        'klik_6'              => 'Klik keenam (marah & kabur)',
        'kabur_intip'         => 'Setelah kabur: mengintip',
        'tahan_awal'          => 'Klik tahan: protes',
        'tahan_lanjut'        => 'Klik tahan: kesal menendang',
        'tahan_lepas'         => 'Klik tahan: dilepaskan',
        'seret_angkat'        => 'Seret: saat diangkat',
        'seret_lempar'        => 'Seret: mendarat setelah dilempar',
        'seret_turun'         => 'Seret: diturunkan pelan',
        'seret_marah'         => 'Seret: pusing dilempar 3x',
        'seret_ketemu_makan'  => 'Seret: jatuh dekat makanan',
        'seret_ketemu_betina' => 'Seret: jatuh dekat semut betina',
        'tidur_menguap'       => 'Tidur: menguap',
        'tidur_nyenyak'       => 'Tidur: terlelap',
        'tidur_bangun'        => 'Tidur: bangun kaget',
        'makan_temu'          => 'Makan: menemukan makanan',
        'makan_kunyah'        => 'Makan: mengunyah',
        'makan_selesai'       => 'Makan: selesai kenyang',
        'makan_geser'         => 'Makan: makanan digeser user',
        'malu_intip'          => 'Malu: mengintip dari tepi',
        'malu_kembali'        => 'Malu: kembali ke panggung',
        'betina_jantan_awal'  => 'Betina: jantan menyapa',
        'betina_jantan_balas' => 'Betina: jantan membalas',
        'betina_jantan_akhir' => 'Betina: jantan ditinggal',
        'betina_sapa'         => 'Betina: menyapa',
        'betina_obrol'        => 'Betina: berbicara',
        'betina_pamit'        => 'Betina: berpamitan',
        'betina_kaget_angkat' => 'Betina: kaget jantan diangkat',
        'betina_kaget_lempar' => 'Betina: kaget jantan jatuh',
    );
}

function semut_csrf_token() {
    if (empty($_SESSION['ant_widget_csrf']) || !is_string($_SESSION['ant_widget_csrf'])) {
        try {
            $_SESSION['ant_widget_csrf'] = bin2hex(random_bytes(24));
        } catch (Throwable $e) {
            $_SESSION['ant_widget_csrf'] = hash('sha256', uniqid('ant', true) . mt_rand());
        }
    }
    return $_SESSION['ant_widget_csrf'];
}

function semut_check_csrf() {
    $received = isset($_POST['csrf']) ? (string)$_POST['csrf'] : '';
    $stored = isset($_SESSION['ant_widget_csrf']) ? (string)$_SESSION['ant_widget_csrf'] : '';
    if ($stored === '' || !hash_equals($stored, $received)) {
        semut_json(array('ok' => false, 'error' => 'Sesi formulir kedaluwarsa. Muat ulang halaman.'), 403);
    }
}

function semut_json($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, private');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function semut_validate_text($value) {
    $value = trim((string)$value);
    $count = function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : preg_match_all('/./us', $value, $unused);
    if ($value === '' || $count > 220) {
        semut_json(array('ok' => false, 'error' => 'Kalimat harus 1–220 karakter.'), 422);
    }
    return $value;
}

function semut_validate_date($value) {
    $value = trim((string)$value);
    if ($value === '') return null;
    $date = DateTime::createFromFormat('!Y-m-d', $value);
    if (!$date || $date->format('Y-m-d') !== $value) {
        semut_json(array('ok' => false, 'error' => 'Tanggal tidak valid.'), 422);
    }
    return $value;
}
