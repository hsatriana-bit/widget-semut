<?php
require_once __DIR__ . '/_common.php';

$action = isset($_REQUEST['action']) ? (string)$_REQUEST['action'] : 'public';
$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';

try {
    $pdo = semut_get_pdo();
    $cfg = semut_get_config();
    $tzName = (string)($cfg['timezone'] ?? 'Asia/Jakarta');

    if ($method === 'GET' && $action === 'public') {
        try {
            $tz = new DateTimeZone($tzName);
        } catch (Throwable $e) {
            $tz = new DateTimeZone('Asia/Jakarta');
        }
        $tanggalLokal = (new DateTimeImmutable('now', $tz))->format('Y-m-d');

        $stmt = $pdo->prepare("
            SELECT id, teks
            FROM ant_widget_announcements
            WHERE aktif = 1
              AND (tanggal_mulai IS NULL OR tanggal_mulai <= ?)
              AND (tanggal_selesai IS NULL OR tanggal_selesai >= ?)
            ORDER BY id DESC
            LIMIT 30
        ");
        $stmt->execute(array($tanggalLokal, $tanggalLokal));
        $announcements = $stmt->fetchAll(PDO::FETCH_ASSOC);
        shuffle($announcements);

        $stmtLines = $pdo->query('SELECT konteks, teks FROM ant_widget_lines WHERE aktif = 1 ORDER BY urutan, id');
        $lines = array();
        foreach ($stmtLines->fetchAll(PDO::FETCH_ASSOC) as $row) {
            if (!isset($lines[$row['konteks']])) {
                $lines[$row['konteks']] = array();
            }
            $lines[$row['konteks']][] = $row['teks'];
        }
        foreach ($lines as $k => $arr) {
            shuffle($lines[$k]);
        }

        semut_json(array('ok' => true, 'announcements' => $announcements, 'lines' => $lines));
    }

    if (!semut_is_admin()) {
        semut_json(array('ok' => false, 'error' => 'Sesi admin diperlukan. Silakan login di php/admin.php.'), 403);
    }

    if ($method === 'GET' && $action === 'admin') {
        $messages = $pdo->query('SELECT id, teks, aktif, tanggal_mulai, tanggal_selesai FROM ant_widget_announcements ORDER BY id DESC')->fetchAll(PDO::FETCH_ASSOC);
        $lines = $pdo->query('SELECT id, konteks, teks, aktif, urutan FROM ant_widget_lines ORDER BY konteks, urutan, id')->fetchAll(PDO::FETCH_ASSOC);
        semut_json(array('ok' => true, 'messages' => $messages, 'lines' => $lines, 'contexts' => semut_contexts()));
    }

    if ($method !== 'POST') {
        semut_json(array('ok' => false, 'error' => 'Metode permintaan tidak didukung.'), 405);
    }

    semut_check_csrf();
    $id = isset($_POST['id']) ? (int)$_POST['id'] : 0;
    $active = (isset($_POST['aktif']) && (string)$_POST['aktif'] === '1') ? 1 : 0;

    switch ($action) {
        case 'save_announcement':
            $txt   = semut_validate_text(isset($_POST['teks']) ? $_POST['teks'] : '');
            $start = semut_validate_date(isset($_POST['tanggal_mulai']) ? $_POST['tanggal_mulai'] : '');
            $end   = semut_validate_date(isset($_POST['tanggal_selesai']) ? $_POST['tanggal_selesai'] : '');
            if ($start !== null && $end !== null && $start > $end) {
                semut_json(array('ok' => false, 'error' => 'Tanggal mulai tidak boleh setelah tanggal selesai.'), 422);
            }
            if ($id > 0) {
                $st = $pdo->prepare('UPDATE ant_widget_announcements SET teks = ?, tanggal_mulai = ?, tanggal_selesai = ?, aktif = ? WHERE id = ?');
                $st->execute(array($txt, $start, $end, $active, $id));
            } else {
                $st = $pdo->prepare('INSERT INTO ant_widget_announcements (teks, tanggal_mulai, tanggal_selesai, aktif) VALUES (?, ?, ?, ?)');
                $st->execute(array($txt, $start, $end, $active));
            }
            break;

        case 'save_line':
            $txt     = semut_validate_text(isset($_POST['teks']) ? $_POST['teks'] : '');
            $context = isset($_POST['konteks']) ? (string)$_POST['konteks'] : '';
            if (!array_key_exists($context, semut_contexts())) {
                semut_json(array('ok' => false, 'error' => 'Kategori adegan tidak dikenal.'), 422);
            }
            if ($id > 0) {
                $st = $pdo->prepare('UPDATE ant_widget_lines SET konteks = ?, teks = ?, aktif = ? WHERE id = ?');
                $st->execute(array($context, $txt, $active, $id));
            } else {
                $st = $pdo->prepare('INSERT INTO ant_widget_lines (konteks, teks, aktif) VALUES (?, ?, ?)');
                $st->execute(array($context, $txt, $active));
            }
            break;

        case 'toggle_announcement':
        case 'toggle_line':
            if ($id < 1) semut_json(array('ok' => false, 'error' => 'ID tidak valid.'), 422);
            $table = ($action === 'toggle_line') ? 'ant_widget_lines' : 'ant_widget_announcements';
            $st = $pdo->prepare('UPDATE ' . $table . ' SET aktif = ? WHERE id = ?');
            $st->execute(array($active, $id));
            break;

        case 'delete_announcement':
        case 'delete_line':
            if ($id < 1) semut_json(array('ok' => false, 'error' => 'ID tidak valid.'), 422);
            $table = ($action === 'delete_line') ? 'ant_widget_lines' : 'ant_widget_announcements';
            $st = $pdo->prepare('DELETE FROM ' . $table . ' WHERE id = ?');
            $st->execute(array($id));
            break;

        default:
            semut_json(array('ok' => false, 'error' => 'Aksi tidak dikenal.'), 422);
    }

    semut_json(array('ok' => true, 'message' => 'Perubahan tersimpan.'));
} catch (Throwable $e) {
    error_log('[ANT WIDGET] ' . $e->getMessage());
    semut_json(array(
        'ok'    => false,
        'error' => 'Database belum siap atau ada kesalahan penyimpanan. Pastikan php/config.php dan php/schema.sql sudah terpasang.'
    ), 500);
}
