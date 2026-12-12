/* =====================================================================
   tutorial.js — popup video tutorial untuk PDLH Ordo 2 (fitur tambahan)

   Saat web dibuka, muncul jendela video. Fitur:
     - Putar / jeda, mundur 10 detik, maju 10 detik, geser posisi (seek), suara, bisu
     - LEWATI  : menutup tutorial (video dijeda). Centang "Jangan tampilkan lagi" bila tidak mau muncul otomatis
     - KECILKAN: video mengecil ke pojok kanan bawah dan TETAP BERJALAN, jadi web bisa dipakai sambil mendengarkan
     - PERBESAR: kembali ke jendela besar
     - Hanya suara (tombol 🎧 pada mode kecil): video disembunyikan, suara tetap jalan
     - Layar penuh (⛶)
     - Tombol "▶ Tutorial" di pojok kanan bawah untuk membuka lagi setelah dilewati
     - Tombol media di HP / keyboard (lewat Media Session) bila browser mendukung

   Cara memasang video: simpan file video sebagai "tutorial.mp4" di folder yang sama dengan
   index.html. Kalau namanya berbeda, ubah KONFIG.video di bawah.

   File ini berdiri sendiri (dibungkus fungsi, tidak mengubah script.js). Jika ada error di sini,
   bagian lain web tetap jalan. Gaya tampilan ada di tutorial.css.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- 1. KONFIGURASI (ubah di sini) ---------- */
  const KONFIG = {
    video: 'tutorial.mp4',               // nama file video, satu folder dengan index.html
    poster: '',                          // opsional: gambar sampul, misalnya 'tutorial.jpg'
    judul: 'Cara memakai PDLH Ordo 2',   // judul di kepala jendela
    tampilOtomatis: true,                // true = popup muncul sendiri saat web dibuka
    cobaPutarOtomatis: false,            // true = coba langsung memutar (umumnya diblokir browser bila bersuara)
    loncat: 10,                          // detik untuk tombol mundur / maju
    kunciIngat: 'pdlh_tutorial_sembunyi' // nama penyimpanan pilihan "jangan tampilkan lagi"
  };

  /* ---------- 2. PEMBANTU ---------- */
  function el(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  }
  function tombol(teks, judul, aksi, kelas) {
    const b = el('button', kelas || '', teks);
    b.type = 'button';
    b.title = judul;
    b.setAttribute('aria-label', judul);
    b.addEventListener('click', aksi);
    return b;
  }
  function rentang(kelas, min, max, step, nilai, label) {
    const r = el('input', kelas);
    r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = nilai;
    r.setAttribute('aria-label', label);
    return r;
  }
  const mmss = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
  const adaLayarPenuh = () => document.fullscreenElement || document.webkitFullscreenElement;

  /* ---------- 3. MEMBANGUN ELEMEN ---------- */
  const akar = el('div', 'tut tut-besar');             // pembungkus; kelas tut-besar / tut-mini menentukan mode
  akar.setAttribute('role', 'dialog');
  akar.setAttribute('aria-label', 'Video tutorial');
  akar.hidden = true;
  const jendela = el('div', 'tut-win');

  // kepala: judul + tombol aksi
  const kepala = el('div', 'tut-kepala');
  const judul = el('b', 'tut-judul', KONFIG.judul);
  const aksi = el('span', 'tut-aksi');
  const bSuara = tombol('🎧', 'Hanya suara (video disembunyikan, suara tetap jalan)', alihSuara, 'tut-hanya-mini');
  const bKecil = tombol('— Kecilkan', 'Kecilkan ke pojok; video tetap berjalan', kecilkan, 'tut-hanya-besar');
  const bBesar = tombol('▢ Perbesar', 'Perbesar kembali', besarkan, 'tut-hanya-mini');
  const bPenuh = tombol('⛶', 'Layar penuh', alihLayarPenuh, 'tut-hanya-besar');
  const bLewati = tombol('✕ Lewati', 'Lewati tutorial (tutup)', lewati, 'tut-lewati');
  aksi.append(bSuara, bKecil, bBesar, bPenuh, bLewati);
  kepala.append(judul, aksi);

  // layar: video + tombol mulai + pesan galat
  const layar = el('div', 'tut-layar');
  const video = document.createElement('video');
  video.preload = 'metadata';                          // hanya data awal yang diunduh; file 30 MB tidak langsung ditarik semua
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  if (KONFIG.poster) video.poster = KONFIG.poster;
  const bMulai = tombol('▶ Tonton tutorial', 'Putar video', putar, 'tut-mulai');
  const pesan = el('div', 'tut-pesan');
  pesan.hidden = true;
  layar.append(video, bMulai, pesan);

  // bilah kontrol
  const bar = el('div', 'tut-bar');
  const bMundur = tombol('⏪ ' + KONFIG.loncat, 'Mundur ' + KONFIG.loncat + ' detik', () => lompat(-KONFIG.loncat), 'tut-hanya-besar');
  const bMain = tombol('▶', 'Putar / jeda', alihMain);
  const bMaju = tombol(KONFIG.loncat + ' ⏩', 'Maju ' + KONFIG.loncat + ' detik', () => lompat(KONFIG.loncat), 'tut-hanya-besar');
  const seek = rentang('tut-seek', 0, 1000, 1, 0, 'Posisi video');
  const waktu = el('span', 'tut-waktu', '0:00 / 0:00');
  const bBisu = tombol('🔊', 'Bisukan / nyalakan suara', alihBisu);
  const vol = rentang('tut-vol tut-hanya-besar', 0, 1, 0.05, 1, 'Volume');
  bar.append(bMundur, bMain, bMaju, seek, waktu, bBisu, vol);

  // pilihan "jangan tampilkan lagi"
  const ingat = el('label', 'tut-ingat tut-hanya-besar');
  const cek = el('input');
  cek.type = 'checkbox';
  ingat.append(cek, document.createTextNode(' Jangan tampilkan lagi saat web dibuka'));

  jendela.append(kepala, layar, bar, ingat);
  akar.append(jendela);
  const buka = tombol('▶ Tutorial', 'Buka video tutorial', tampil, 'tut-buka');
  buka.hidden = true;
  document.body.append(akar, buka);

  /* ---------- 4. MODE TAMPILAN: 'besar' | 'mini' | 'tutup' ---------- */
  let mode = 'tutup', siap = false, sedangGeser = false;

  // Video baru mulai dimuat saat popup pertama kali dibuka (hemat kuota bila popup disembunyikan).
  function siapkan() {
    if (siap) return;
    siap = true;
    video.src = KONFIG.video + '#t=0.1';               // "#t=0.1" membuat bingkai pertama tampil sebagai sampul
  }
  function atur(modeBaru) {
    mode = modeBaru;
    akar.hidden = modeBaru === 'tutup';
    akar.classList.toggle('tut-besar', modeBaru === 'besar');
    akar.classList.toggle('tut-mini', modeBaru === 'mini');
    if (modeBaru !== 'mini') akar.classList.remove('tut-audio');
    akar.setAttribute('aria-modal', modeBaru === 'besar' ? 'true' : 'false');
    buka.hidden = modeBaru !== 'tutup';
    document.body.style.overflow = modeBaru === 'besar' ? 'hidden' : '';   // kunci gulir halaman hanya saat jendela besar
    perbaruiAlihSuara();
  }
  function tampil() {
    siapkan();
    if (video.ended) video.currentTime = 0;
    atur('besar');
    (bMulai.hidden ? bMain : bMulai).focus({ preventScroll: true });
  }
  function kecilkan() { keluarLayarPenuh(); atur('mini'); }
  function besarkan() { atur('besar'); }
  function lewati() { video.pause(); keluarLayarPenuh(); atur('tutup'); }

  /* ---------- 5. KONTROL PEMUTARAN ---------- */
  function putar() {
    const p = video.play();
    if (p && p.catch) p.catch(function () { /* diblokir browser atau dibatalkan: tombol tetap bisa ditekan lagi */ });
  }
  function alihMain() { if (video.paused) putar(); else video.pause(); }
  function lompat(detik) {
    if (isFinite(video.duration)) video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + detik));
  }
  function alihBisu() { video.muted = !video.muted; }
  function alihSuara() { akar.classList.toggle('tut-audio'); perbaruiAlihSuara(); }
  function perbaruiAlihSuara() {
    const hanyaSuara = akar.classList.contains('tut-audio');
    bSuara.textContent = hanyaSuara ? '🎬' : '🎧';
    bSuara.title = hanyaSuara ? 'Tampilkan video lagi' : 'Hanya suara (video disembunyikan, suara tetap jalan)';
  }

  /* ---------- 6. LAYAR PENUH ---------- */
  function keluarLayarPenuh() {
    if (!adaLayarPenuh()) return;
    const keluar = document.exitFullscreen || document.webkitExitFullscreen;
    if (keluar) Promise.resolve(keluar.call(document)).catch(function () {});
  }
  function alihLayarPenuh() {
    if (adaLayarPenuh()) { keluarLayarPenuh(); return; }
    const minta = jendela.requestFullscreen || jendela.webkitRequestFullscreen;
    const cadangan = () => { if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); };   // iPhone: hanya videonya
    if (minta) Promise.resolve(minta.call(jendela)).catch(cadangan); else cadangan();
  }
  function perbaruiLayarPenuh() {
    const aktif = !!adaLayarPenuh();
    bPenuh.textContent = aktif ? '🗗' : '⛶';
    bPenuh.title = aktif ? 'Keluar layar penuh' : 'Layar penuh';
  }
  document.addEventListener('fullscreenchange', perbaruiLayarPenuh);
  document.addEventListener('webkitfullscreenchange', perbaruiLayarPenuh);

  /* ---------- 7. SINKRONISASI TAMPILAN DENGAN VIDEO ---------- */
  function perbaruiWaktu() {
    const d = video.duration, t = video.currentTime;
    waktu.textContent = mmss(t) + ' / ' + mmss(d);
    if (!sedangGeser && isFinite(d) && d > 0) seek.value = Math.round(t / d * 1000);
  }
  video.addEventListener('play', function () {
    bMain.textContent = '❚❚';
    bMulai.hidden = true;
    pesan.hidden = true;
  });
  video.addEventListener('pause', function () { bMain.textContent = '▶'; });
  video.addEventListener('ended', function () {
    bMain.textContent = '↻';
    bMulai.textContent = '↻ Putar ulang';
    bMulai.hidden = false;
  });
  ['timeupdate', 'loadedmetadata', 'durationchange'].forEach(function (n) { video.addEventListener(n, perbaruiWaktu); });
  video.addEventListener('volumechange', function () {
    bBisu.textContent = video.muted || video.volume === 0 ? '🔇' : '🔊';
    vol.value = video.muted ? 0 : video.volume;
  });
  video.addEventListener('error', function () {
    pesan.textContent = 'Video tutorial tidak bisa dimuat. Pastikan file "' + KONFIG.video +
      '" ada di folder yang sama dengan index.html dan berformat MP4 (H.264).';
    pesan.hidden = false;
    bMulai.hidden = true;
  });
  video.addEventListener('click', alihMain);                    // klik pada video = putar / jeda

  seek.addEventListener('pointerdown', function () { sedangGeser = true; });
  ['pointerup', 'pointercancel', 'change'].forEach(function (n) { seek.addEventListener(n, function () { sedangGeser = false; }); });
  seek.addEventListener('input', function () {
    if (isFinite(video.duration)) video.currentTime = video.duration * seek.value / 1000;
    perbaruiWaktu();
  });
  vol.addEventListener('input', function () { video.muted = false; video.volume = +vol.value; });

  /* ---------- 8. KEYBOARD, PENYIMPANAN PILIHAN, MEDIA SESSION ---------- */
  document.addEventListener('keydown', function (e) {
    if (mode !== 'besar') return;
    if (e.key === 'Escape' && !adaLayarPenuh()) { kecilkan(); return; }       // Esc = kecilkan (bukan menutup)
    const tag = (e.target && e.target.tagName) || '';
    if (e.key === ' ' && !/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(tag)) { e.preventDefault(); alihMain(); }   // Spasi = putar / jeda
  });

  function tersembunyi() { try { return localStorage.getItem(KONFIG.kunciIngat) === '1'; } catch (e) { return false; } }
  cek.checked = tersembunyi();
  cek.addEventListener('change', function () {
    try { if (cek.checked) localStorage.setItem(KONFIG.kunciIngat, '1'); else localStorage.removeItem(KONFIG.kunciIngat); } catch (e) { /* penyimpanan tidak tersedia */ }
  });

  // Tombol media bawaan HP / keyboard / layar kunci (bila browser mendukung).
  if ('mediaSession' in navigator) {
    try {
      if (typeof MediaMetadata !== 'undefined') navigator.mediaSession.metadata = new MediaMetadata({ title: KONFIG.judul, artist: 'PDLH Ordo 2' });
      navigator.mediaSession.setActionHandler('play', putar);
      navigator.mediaSession.setActionHandler('pause', function () { video.pause(); });
      navigator.mediaSession.setActionHandler('seekbackward', function () { lompat(-KONFIG.loncat); });
      navigator.mediaSession.setActionHandler('seekforward', function () { lompat(KONFIG.loncat); });
    } catch (e) { /* sebagian aksi tidak didukung: abaikan */ }
  }

  /* ---------- 9. MULAI ---------- */
  if (KONFIG.tampilOtomatis && !tersembunyi()) {
    tampil();
    if (KONFIG.cobaPutarOtomatis) putar();
  } else {
    atur('tutup');                                      // hanya tombol "▶ Tutorial" yang terlihat
  }
})();
