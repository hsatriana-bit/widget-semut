<?php
require_once __DIR__ . '/_common.php';

$token = semut_csrf_token();
$configReady = semut_config_exists();
$loginError = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['auth_action'])) {
    $authAct = (string)$_POST['auth_action'];
    $postCsrf = (string)($_POST['csrf'] ?? '');
    if ($postCsrf === '' || !hash_equals($token, $postCsrf)) {
        $loginError = 'Sesi formulir kedaluwarsa. Muat ulang halaman lalu coba lagi.';
    } elseif ($authAct === 'logout') {
        unset($_SESSION['ant_widget_admin']);
        header('Location: admin.php');
        exit;
    } elseif ($authAct === 'login' && $configReady) {
        $pw = (string)($_POST['password'] ?? '');
        if (semut_verify_admin_password($pw)) {
            session_regenerate_id(true);
            $_SESSION['ant_widget_admin'] = true;
            header('Location: admin.php');
            exit;
        }
        $loginError = 'Password salah. Periksa `admin_password` di php/config.php.';
    }
}

$isLoggedIn = ($configReady && semut_is_admin());
?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pengaturan Widget Semut</title>
<style>
:root{--ink:#1d2b3a;--soft:#64748b;--line:#dce5ef;--white:#fff;--blue:#1565bc;--bg:#f4f7fb;--ok:#127449;--bad:#b63542}
*{box-sizing:border-box}
body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;margin:0;background:var(--bg);color:var(--ink)}
.semut-admin{width:100%;max-width:980px;padding:28px 20px 88px;margin:0 auto}
.semut-header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px}
.semut-header-l{display:flex;align-items:center;gap:14px}
.semut-header-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.semut-face{font-size:32px;background:#e6f3ff;border-radius:16px;padding:12px 14px;line-height:1}
.semut-header h1{font-size:1.5rem;margin:0 0 3px}
.semut-header p{margin:0;color:var(--soft);font-size:.9rem}
.semut-banner{background:#e8f8ef;border:1px solid #b9e0c9;color:#27533d;border-radius:12px;padding:13px 15px;margin-bottom:16px;font-size:.88rem;line-height:1.5}
.semut-tabs{display:flex;gap:6px;background:#e9edf5;padding:6px;border-radius:14px;margin-bottom:16px}
.semut-tabs button{cursor:pointer;flex:1;font:inherit;font-size:.94rem;font-weight:700;border:0;border-radius:10px;background:transparent;padding:11px;color:#57687b}
.semut-tabs button.active{color:#145aa2;background:white;box-shadow:0 1px 5px #c3cfdd}
.semut-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:14px 0}
.semut-search{border:1px solid #c6d5e5;border-radius:11px;padding:11px 14px;background:#fff;color:var(--ink);font:inherit;min-width:200px;flex:1}
.semut-primary{background:#1565bc!important;color:white!important;border:0!important;box-shadow:0 3px 0 #0c4281}
.semut-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid #c3d4e5;border-radius:10px;padding:9px 14px;cursor:pointer;background:#fff;color:#34516a;font:inherit;font-weight:700;font-size:.86rem;min-height:40px;text-decoration:none}
.semut-btn:hover{filter:brightness(.97)}
.semut-btn:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #7ab1f5;outline-offset:2px}
.semut-count{color:var(--soft);font-size:.82rem}
.semut-list{display:grid;gap:9px}
.semut-item{background:#fff;border:1px solid var(--line);border-radius:13px;padding:14px;display:flex;gap:13px;align-items:center;min-width:0}
.semut-item.off{opacity:.62}
.semut-item-main{min-width:0;flex:1}
.semut-item-main p{font-size:.94rem;line-height:1.45;margin:5px 0 3px;white-space:pre-wrap;overflow-wrap:anywhere}
.semut-item-meta{font-size:.78rem;color:var(--soft)}
.semut-chip{background:#eef4fb;color:#285987;border-radius:20px;padding:3px 9px;font-weight:700;font-size:.73rem;display:inline-block}
.semut-actions{display:flex;align-items:center;gap:5px;flex-shrink:0}
.semut-actions button{border:1px solid #d6e0ec;border-radius:9px;background:white;min-width:39px;min-height:38px;font-size:.88rem;cursor:pointer;padding:0 9px}
.semut-actions button[aria-pressed="true"]{background:#e7f9ef;color:var(--ok);border-color:#a8dfc2}
.semut-actions button[aria-pressed="false"]{color:#8794a2}
.semut-empty{border:1px dashed #cad5e1;text-align:center;padding:32px;color:var(--soft);background:white;border-radius:14px}
.semut-editor{background:#fff;border:1px solid #bfd3e9;border-radius:16px;padding:20px;margin:16px 0;box-shadow:0 12px 32px rgba(20,46,82,.07)}
.semut-editor h2{margin:0 0 14px;font-size:1.1rem}
.semut-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.semut-field{display:grid;gap:5px;font-weight:700;font-size:.82rem}
.semut-field.full{grid-column:1/-1}
.semut-field input,.semut-field select,.semut-field textarea{border:1px solid #bfcddd;border-radius:10px;padding:11px 12px;font:inherit;font-weight:400;color:#20344a;background:#fff;min-width:0;width:100%}
.semut-field textarea{min-height:92px;resize:vertical}
.semut-editor-foot{display:flex;gap:8px;justify-content:flex-end;align-items:center;margin-top:16px}
.semut-switch{display:flex;align-items:center;gap:8px;font-size:.86rem;font-weight:600;cursor:pointer}
.semut-switch input{width:18px;height:18px;accent-color:#167b50}
.semut-help{color:var(--soft);font-size:.8rem;line-height:1.5}
.semut-toast{padding:12px 15px;background:#1c7f58;color:#fff;border-radius:12px;margin:12px 0;font-weight:600}
.semut-toast.error{background:var(--bad)}
.semut-hidden{display:none!important}
.semut-footer{font-size:.8rem;color:#8090a1;margin-top:22px}
.auth-card{max-width:440px;margin:70px auto;background:#fff;border:1px solid var(--line);border-radius:20px;padding:28px 26px;box-shadow:0 14px 36px rgba(20,46,82,.08)}
.auth-card h1{margin:10px 0 4px;font-size:1.35rem}
.auth-card p{margin:0 0 18px;color:var(--soft);font-size:.9rem;line-height:1.5}
.auth-card code{background:#eef4fb;padding:2px 6px;border-radius:6px;font-size:.85em;color:#145aa2}
@media(max-width:540px){
  .semut-header h1{font-size:1.22rem}
  .semut-face{font-size:26px;padding:10px}
  .semut-tools{flex-direction:column;align-items:stretch}
  .semut-item{flex-wrap:wrap}
  .semut-actions{width:100%;justify-content:flex-end}
  .semut-form-grid{grid-template-columns:1fr}
  .semut-editor{padding:15px}
  .semut-tabs button{padding:11px 6px;font-size:.86rem}
}
</style>
</head>
<body>

<?php if (!$configReady): ?>
  <main class="auth-card">
    <div class="semut-face" style="display:inline-block">🐜</div>
    <h1>Setup Awal Diperlukan</h1>
    <p>File konfigurasi <code>php/config.php</code> belum ditemukan. Ikuti 2 langkah singkat berikut:</p>
    <ol style="margin:0 0 18px 18px;padding:0;font-size:.9rem;line-height:1.65;color:#334155">
      <li>Salin <code>php/config.example.php</code> menjadi <code>php/config.php</code> lalu isi koneksi MySQL &amp; password admin.</li>
      <li>Import file <code>php/schema.sql</code> ke database MySQL Anda via phpMyAdmin.</li>
    </ol>
    <a class="semut-btn semut-primary" href="admin.php" style="width:100%">Muat Ulang Halaman</a>
  </main>

<?php elseif (!$isLoggedIn): ?>
  <main class="auth-card">
    <div class="semut-face" style="display:inline-block">🐜</div>
    <h1>Login Pengaturan Semut</h1>
    <p>Masukkan password admin yang diatur pada <code>php/config.php</code>.</p>
    <?php if ($loginError !== ''): ?>
      <div class="semut-toast error" role="alert"><?= semut_h($loginError) ?></div>
    <?php endif; ?>
    <form method="post" action="admin.php">
      <input type="hidden" name="csrf" value="<?= semut_h($token) ?>">
      <input type="hidden" name="auth_action" value="login">
      <label class="semut-field" style="margin-bottom:14px">
        <span>Password Admin</span>
        <input type="password" name="password" required autofocus placeholder="Masukkan password...">
      </label>
      <button type="submit" class="semut-btn semut-primary" style="width:100%">Masuk</button>
    </form>
  </main>

<?php else: ?>
  <main class="semut-admin" id="semutAdmin">
    <header class="semut-header">
      <div class="semut-header-l">
        <div class="semut-face">🐜</div>
        <div>
          <h1>Pengaturan Widget Semut</h1>
          <p>Kelola Pesan Admin terjadwal &amp; kalimat percakapan maskot semut</p>
        </div>
      </div>
      <div class="semut-header-r">
        <a class="semut-btn" href="../index.html" target="_blank" rel="noopener">👀 Lihat Demo</a>
        <form method="post" action="admin.php" style="margin:0">
          <input type="hidden" name="csrf" value="<?= semut_h($token) ?>">
          <input type="hidden" name="auth_action" value="logout">
          <button type="submit" class="semut-btn">Keluar</button>
        </form>
      </div>
    </header>

    <div class="semut-banner">
      🐜 <strong>Semua animasi tetap terjaga.</strong> Perubahan pesan &amp; kalimat di sini langsung diambil otomatis oleh widget semut melalui <code>php/api.php?action=public</code> tanpa mengubah kode animasi.
    </div>

    <div class="semut-tabs" role="tablist" aria-label="Bagian Pengaturan Semut">
      <button id="tabMessages" role="tab" aria-selected="true" class="active" type="button">📢 Pesan Admin</button>
      <button id="tabLines" role="tab" aria-selected="false" type="button">💬 Kalimat Semut</button>
    </div>

    <div id="toast" class="semut-toast semut-hidden" role="status"></div>
    <p class="semut-help" id="description">Pengumuman singkat dari Admin. Bisa dijadwalkan tanggal mulai dan berakhir.</p>

    <div class="semut-tools">
      <input class="semut-search" id="search" type="search" placeholder="🔎 Cari pesan..." aria-label="Cari pesan langsung">
      <span class="semut-count" id="count"></span>
      <button class="semut-btn semut-primary" id="addBtn" type="button">＋ Tambah Pesan</button>
    </div>

    <section class="semut-editor semut-hidden" id="editor" aria-label="Editor pesan">
      <h2 id="editorTitle">Tambah pesan</h2>
      <form id="editForm">
        <input type="hidden" name="id" id="rowId" value="0">
        <input type="hidden" name="csrf" value="<?= semut_h($token) ?>">
        <div class="semut-form-grid">
          <label class="semut-field full">
            <span>Isi kalimat</span>
            <textarea name="teks" id="sentence" maxlength="220" required placeholder="Ketik kalimat semut…"></textarea>
            <span class="semut-help">Maksimal 220 karakter. Teks biasa, tanpa HTML.</span>
          </label>
          <label class="semut-field full semut-hidden" id="contextWrap">
            <span>Jenis adegan / konteks</span>
            <select name="konteks" id="contextSelect"></select>
            <span class="semut-help">Kalimat dipilih secara acak merata (shuffle bag) sesuai gerakan semut.</span>
          </label>
          <label class="semut-field" id="startWrap">
            <span>Mulai tampil (opsional)</span>
            <input type="date" name="tanggal_mulai" id="start">
          </label>
          <label class="semut-field" id="endWrap">
            <span>Berakhir (opsional)</span>
            <input type="date" name="tanggal_selesai" id="end">
          </label>
          <label class="semut-switch full">
            <input type="checkbox" name="aktif" id="enabled" checked> Aktifkan kalimat ini
          </label>
        </div>
        <div class="semut-editor-foot">
          <button class="semut-btn" id="cancelBtn" type="button">Batal</button>
          <button class="semut-btn semut-primary" id="saveBtn" type="submit">💾 Simpan</button>
        </div>
      </form>
    </section>

    <section class="semut-list" id="list" aria-live="polite">
      <div class="semut-empty">Memuat data...</div>
    </section>

    <p class="semut-footer">Widget Semut Interaktif &middot; Sisipkan <code>&lt;?php include 'php/widget.php'; ?&gt;</code> di halaman web Anda untuk menampilkan semut.</p>
  </main>

  <script>
  (function(){'use strict';
  const endpoint='api.php';
  const csrf=<?= json_encode($token) ?>;
  const $=id=>document.getElementById(id);
  const state={tab:'messages',messages:[],lines:[],contexts:{},editing:false};
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function toast(msg,error){
    const el=$('toast');
    el.textContent=msg;
    el.className='semut-toast'+(error?' error':'');
    setTimeout(()=>{if(el.textContent===msg)el.classList.add('semut-hidden');},4500);
  }

  async function call(action,data){
    const form=new FormData();
    form.append('action',action);
    form.append('csrf',csrf);
    if(data)Object.entries(data).forEach(([k,v])=>form.append(k,v==null?'':v));
    const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',body:form,cache:'no-store'});
    const json=await response.json();
    if(!response.ok||!json.ok)throw Error(json.error||'Gagal menyimpan');
    return json;
  }

  async function load(){
    try{
      const r=await fetch(endpoint+'?action=admin',{credentials:'same-origin',cache:'no-store'});
      const d=await r.json();
      if(!d.ok)throw Error(d.error||'Gagal memuat');
      state.messages=d.messages;
      state.lines=d.lines;
      state.contexts=d.contexts;
      const s=$('contextSelect');
      s.replaceChildren();
      Object.entries(state.contexts).forEach(([v,t])=>{
        const o=document.createElement('option');
        o.value=v;o.textContent=t;s.append(o);
      });
      render();
    }catch(e){
      $('list').innerHTML='<div class="semut-empty">'+esc(e.message)+'</div>';
      toast(e.message,true);
    }
  }

  function render(){
    const isLine=state.tab==='lines';
    const q=$('search').value.toLocaleLowerCase('id');
    const data=(isLine?state.lines:state.messages).filter(x=>(x.teks+' '+(isLine?(state.contexts[x.konteks]||''):'')).toLocaleLowerCase('id').includes(q));
    $('count').textContent=data.length+' dari '+(isLine?state.lines.length:state.messages.length)+' kalimat';
    $('description').textContent=isLine
      ?'Kalimat bawaan sesuai adegan semut. Anda dapat mengedit, menambah variasi, atau menonaktifkan.'
      :'Pengumuman singkat dari Admin. Bisa dijadwalkan tanggal mulai dan berakhir.';
    $('addBtn').textContent=isLine?'＋ Tambah Kalimat':'＋ Tambah Pesan';
    $('search').placeholder=isLine?'🔎 Cari kalimat atau kategori...':'🔎 Cari pesan...';
    $('list').innerHTML=data.length?data.map(x=>{
      const context=isLine?'<span class="semut-chip">'+esc(state.contexts[x.konteks]||x.konteks)+'</span>':'';
      const dates=!isLine&&(x.tanggal_mulai||x.tanggal_selesai)?'<div class="semut-item-meta">Jadwal: '+esc(x.tanggal_mulai||'Sekarang')+' s.d. '+esc(x.tanggal_selesai||'Tanpa batas')+'</div>':'';
      return '<article class="semut-item'+(Number(x.aktif)?'':' off')+'">'
        +'<div class="semut-item-main">'+context+'<p>'+esc(x.teks)+'</p>'+dates+'</div>'
        +'<div class="semut-actions">'
        +'<button type="button" data-action="toggle" data-id="'+x.id+'" aria-pressed="'+(Number(x.aktif)?'true':'false')+'" title="Aktif/nonaktif">'+(Number(x.aktif)?'✓ Aktif':'○ Off')+'</button>'
        +'<button type="button" data-action="edit" data-id="'+x.id+'" title="Edit kalimat">✎</button>'
        +'<button type="button" data-action="delete" data-id="'+x.id+'" title="Hapus kalimat">🗑</button>'
        +'</div></article>';
    }).join(''):'<div class="semut-empty">'+(q?'Tidak ada kalimat yang cocok.':'Belum ada kalimat. Klik Tambah untuk mulai.')+'</div>';
  }

  function editor(open,row){
    state.editing=!!open;
    $('editor').classList.toggle('semut-hidden',!open);
    if(!open)return;
    const isLine=state.tab==='lines';
    $('editorTitle').textContent=(row?'Edit ':'Tambah ')+(isLine?'Kalimat Semut':'Pesan Admin');
    $('rowId').value=row?row.id:0;
    $('sentence').value=row?row.teks:'';
    $('enabled').checked=row?!!Number(row.aktif):true;
    $('contextWrap').classList.toggle('semut-hidden',!isLine);
    $('startWrap').classList.toggle('semut-hidden',isLine);
    $('endWrap').classList.toggle('semut-hidden',isLine);
    $('contextSelect').value=row&&isLine?row.konteks:'santai';
    $('start').value=row&&!isLine?(row.tanggal_mulai||''):'';
    $('end').value=row&&!isLine?(row.tanggal_selesai||''):'';
    $('editor').scrollIntoView({behavior:'smooth',block:'nearest'});
    setTimeout(()=>$('sentence').focus(),100);
  }

  function tab(which){
    state.tab=which;
    $('tabMessages').classList.toggle('active',which==='messages');
    $('tabLines').classList.toggle('active',which==='lines');
    $('tabMessages').setAttribute('aria-selected',String(which==='messages'));
    $('tabLines').setAttribute('aria-selected',String(which==='lines'));
    $('search').value='';
    editor(false);
    render();
  }

  $('tabMessages').addEventListener('click',()=>tab('messages'));
  $('tabLines').addEventListener('click',()=>tab('lines'));
  $('search').addEventListener('input',render);
  $('addBtn').addEventListener('click',()=>editor(true,null));
  $('cancelBtn').addEventListener('click',()=>editor(false));

  $('editForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const isLine=state.tab==='lines';
    const data={id:$('rowId').value,teks:$('sentence').value,aktif:$('enabled').checked?'1':'0'};
    if(isLine) data.konteks=$('contextSelect').value;
    else { data.tanggal_mulai=$('start').value; data.tanggal_selesai=$('end').value; }
    const button=$('saveBtn');
    button.disabled=true;
    try{
      await call(isLine?'save_line':'save_announcement',data);
      editor(false);
      await load();
      toast('Kalimat berhasil disimpan.');
    }catch(err){toast(err.message,true);}
    finally{button.disabled=false;}
  });

  $('list').addEventListener('click',async e=>{
    const btn=e.target.closest('button[data-action]');
    if(!btn)return;
    const id=+btn.dataset.id;
    const isLine=state.tab==='lines';
    const row=(isLine?state.lines:state.messages).find(x=>+x.id===id);
    if(!row)return;
    if(btn.dataset.action==='edit'){editor(true,row);return;}
    if(btn.dataset.action==='delete'&&!confirm('Hapus kalimat ini?'))return;
    btn.disabled=true;
    try{
      const name=btn.dataset.action==='delete'
        ?(isLine?'delete_line':'delete_announcement')
        :(isLine?'toggle_line':'toggle_announcement');
      await call(name,{id,aktif:Number(row.aktif)?'0':'1'});
      await load();
      toast(btn.dataset.action==='delete'?'Kalimat dihapus.':'Status berhasil diubah.');
    }catch(err){toast(err.message,true);btn.disabled=false;}
  });

  load();
  })();
  </script>
<?php endif; ?>
</body>
</html>
