<?php
/**
 * Widget Semut Interaktif — Drop-in PHP Include
 *
 * Cara pakai:
 * Sisipkan tepat sebelum tag </body> pada halaman PHP Anda:
 *   <?php $ANT_WIDGET_BASE = '/widget-semut'; include __DIR__ . '/widget-semut/php/widget.php'; ?>
 *
 * Jika variabel $ANT_WIDGET_BASE tidak diatur, path default dianggap '/widget-semut'.
 */
if (!defined('ANT_WIDGET_RENDERED')):
    define('ANT_WIDGET_RENDERED', true);
    $antBase = isset($ANT_WIDGET_BASE) ? rtrim((string)$ANT_WIDGET_BASE, '/') : '/widget-semut';
?>
<link rel="stylesheet" href="<?= htmlspecialchars($antBase, ENT_QUOTES, 'UTF-8') ?>/dist/ant-widget.css?v=1.0.0">
<script>
window.ANT_WIDGET_CONFIG = Object.assign({
  apiUrl: <?= json_encode($antBase . '/php/api.php?action=public', JSON_UNESCAPED_SLASHES) ?>
}, window.ANT_WIDGET_CONFIG || {});
</script>
<script defer src="https://cdn.jsdelivr.net/npm/interactjs@1.10/dist/interact.min.js"></script>
<script defer src="<?= htmlspecialchars($antBase, ENT_QUOTES, 'UTF-8') ?>/dist/ant-widget.js?v=1.0.0"></script>
<?php endif; ?>
