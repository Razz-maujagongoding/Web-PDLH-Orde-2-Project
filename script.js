/* =====================================================================
   PDLH ORDO 2 — script.js
   Persamaan diferensial linear ordo 2 berkoefisien konstan:
       A y'' + B y' + C y = g(x)
   Tanpa pustaka luar. Semua rumus ditulis dengan LaTeX dan dirender oleh
   pengubah LaTeX -> MathML buatan sendiri (bagian 3), jadi bisa offline.

   PETA ISI (cari tulisan "=== N." untuk loncat ke bagian)
     1. KONFIGURASI       warna, batas input, daftar simbol
     2. FORMAT ANGKA      angka(), bulat(), kaliX(), eksp(), jumlahSuku()
     3. RENDERER LATEX    tex(), render()
     4. MODEL MATEMATIKA  hitungModel() (homogen), hitungTakHomogen()
     5. PENJELASAN        rumus(), langkah(), penjelasanFisis(), langkahTakHomogen()
     6. MESIN GRAFIK      Grafik() : zoom, geser, cubit, label, titik yang bisa ditarik
     7. TAB 1  LAB
     8. TAB 2  MATERI
     9. TAB 3  BEDAH 3 KASUS
    10. TAB 4  TAK HOMOGEN & RESONANSI
    11. TAB 5  BANK SOAL
    12. NAVIGASI, ANIMASI, INISIALISASI

   CARA MENGEDIT CEPAT
     - Ganti warna garis grafik       -> objek WARNA (bagian 1)
     - Ganti batas nilai input        -> objek BATAS (bagian 1)
     - Tambah simbol LaTeX            -> tabel YUNANI / SIMBOL / NAMA_FUNGSI (bagian 1)
     - Ubah kalimat penjelasan solver -> bagian 5 (teks di dalam String.raw`...`)
     - Ubah daftar tema cerita soal   -> TEMA_SOAL (bagian 1)
   Catatan: di dalam String.raw`...` tulis LaTeX dengan satu garis miring terbalik (\frac);
   di dalam template biasa `...` harus dua (\\frac).
   ===================================================================== */


/* === 1. KONFIGURASI ================================================= */

const WARNA = {
  kasus: ['', '#2a9d4b', '#d99a00', '#e0592a'],   // warna kurva utama untuk kasus 1, 2, 3
  hijau: '#2a9d4b', kuning: '#d99a00', oranye: '#e0592a',
  ungu: '#6042a6', biru: '#2d70b3', merah: '#c74440',
  abu: '#8f8f8f', hitam: '#111111', hijauMuda: '#bfe3c9'
};

// Batas input Lab. |A| harus di antara BATAS.A; B, C, y(0), y'(0) tidak boleh melebihi BATAS.lain.
// Di luar rentang ini angka desimal tampilan tidak lagi bisa dipercaya (persamaan "stiff").
const BATAS = { A: [1e-3, 1e4], lain: 1e4 };

const ANGKA_PENTING = 4;   // banyak angka penting yang ditampilkan di seluruh aplikasi

const TEMA_SOAL = [
  'pegas dan balok di atas meja', 'ayunan bandul kecil', 'rangkaian listrik RLC', 'suspensi sepeda motor',
  'pintu otomatis dengan peredam', 'getaran jembatan pejalan kaki', 'pelampung yang naik turun di air', 'garpu tala',
  'seismograf', 'kapal yang terombang-ambing', 'shockbreaker mobil', 'mikrofon di dudukan pegas',
  'lengan robot kecil', 'senar gitar yang bergetar'
];

// Tabel untuk renderer LaTeX (bagian 3). Tambahkan baris baru di sini bila perlu simbol lain.
const YUNANI = { alpha: 'α', beta: 'β', theta: 'θ', pi: 'π', omega: 'ω', Delta: 'Δ', zeta: 'ζ', delta: 'δ', tau: 'τ' };
const SIMBOL = {
  pm: '±', cdot: '·', neq: '≠', equiv: '≡', lt: '<', gt: '>', ge: '≥', le: '≤',
  Rightarrow: '⇒', times: '×', in: '∈', gg: '≫', ll: '≪', approx: '≈'
};
const NAMA_FUNGSI = ['cos', 'sin', 'tan', 'ln', 'ker'];


/* === 2. FORMAT ANGKA ================================================ */
/* Semua angka di layar lewat angka(). Angka sangat kecil atau sangat besar ditulis
   dengan notasi ilmiah (1×10⁻⁸), bukan dibulatkan menjadi 0 sehingga tidak ada
   "pembagian dengan nol" semu pada tampilan. */

const $ = id => document.getElementById(id);
const acak = (a, b) => a + Math.floor(Math.random() * (b - a + 1));   // bilangan bulat acak a..b

const bulat = n => +n.toPrecision(ANGKA_PENTING) || 0;   // angka dibulatkan ke ANGKA_PENTING angka penting
const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const BALIK_SUPER = Object.fromEntries(Object.entries(SUPER).map(([k, v]) => [v, k]));

// Angka -> teks. Aman dipakai di teks biasa maupun di dalam rumus $...$ (renderer mengubah ×10⁻⁸ menjadi \times10^{-8}).
function angka(n) {
  n = bulat(n);
  if (n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e6 || a < 1e-3) {
    const [mantis, eks] = n.toExponential(ANGKA_PENTING - 1).split('e');
    return (+mantis).toString().replace('-', '−') + '×10' + [...String(+eks)].map(c => SUPER[c]).join('');
  }
  return String(n).replace('-', '−');
}

// "nx" tanpa angka 1: 1 -> x, -1 -> −x, 2.5 -> 2.5x
const kaliX = n => bulat(n) === 1 ? 'x' : bulat(n) === -1 ? '−x' : angka(n) + 'x';
// e^{nx}; kosong bila n = 0 (karena e^0 = 1 tidak perlu ditulis)
const eksp = n => bulat(n) === 0 ? '' : `e^{${kaliX(n)}}`;
// Koefisien paling depan: 1 -> kosong, -1 -> '-'
const koefDepan = A => bulat(A) === 1 ? '' : bulat(A) === -1 ? '-' : angka(A);

// Suku tambahan dengan tanda: sukuTanda(-3,'y') -> " − 3y"; koefisien ±1 disederhanakan; nol dibuang.
const sukuTanda = (n, s) => bulat(n) === 0 ? '' :
  (n < 0 ? ' − ' : ' + ') + (bulat(Math.abs(n)) === 1 && s !== '' ? '' : angka(Math.abs(n))) + s;

// Jumlah suku rapi dari daftar [[koefisien, faktor], ...]. Suku nol dibuang, koefisien ±1 disederhanakan,
// faktor '' berarti konstanta. Contoh: [[-1,'e^{-x}'],[3,'']] -> "−e^{-x} + 3".
function jumlahSuku(daftar) {
  const ada = daftar.filter(([n]) => bulat(n) !== 0);
  if (!ada.length) return '0';
  return ada.map(([n, f], i) => {
    const tanda = n < 0 ? (i ? ' − ' : '−') : (i ? ' + ' : '');
    const koef = bulat(Math.abs(n)) === 1 && f !== '' ? '' : angka(Math.abs(n));
    return tanda + koef + f;
  }).join('');
}

// Persamaan Ay'' + By' + Cy = 0 dalam LaTeX (lengkap dengan tanda $).
const persamaan = (A, B, C) => `$${koefDepan(A)}y''${sukuTanda(B, "y'")}${sukuTanda(C, 'y')}=0$`;
// Label kasus berwarna.
const lencanaKasus = k => `<span class="badge" style="background:${WARNA.kasus[k]}">KASUS ${k}</span>`;


/* === 3. RENDERER LATEX -> MATHML ==================================== */
/* Mengubah subset LaTeX yang dipakai aplikasi ini menjadi MathML (ditampilkan langsung oleh browser).
   Mendukung: _ ^ ' \frac \sqrt \mathrm \mathbb \operatorname \big, huruf Yunani, fungsi, dan simbol di bagian 1. */

function tex(s) {
  let i = 0;                                              // posisi baca di string s
  const esc = c => c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c;
  const spasi = lebar => `<mspace width="${lebar}em"/>`;
  const huruf = c => /[a-zA-Z]/.test(c || '');

  function argumen() {                                     // satu argumen: {...} atau satu token
    while (s[i] === ' ') i++;
    if (s[i] === '{') { i++; const r = urutan('}'); i++; return r; }
    return token();
  }
  function lekatkan(dasar) {                               // pasang _ ^ dan tanda prima pada token
    let bawah = '', atas = '', prima = 0;
    for (;;) {
      if (s[i] === '_') { i++; bawah = argumen(); }
      else if (s[i] === '^') { i++; atas = argumen(); }
      else if (s[i] === "'") { prima++; i++; }
      else break;
    }
    if (prima) atas = `<mo>${['', '′', '″', '‴'][prima] || '′'.repeat(prima)}</mo>`;
    if (bawah && atas) return `<msubsup>${dasar}${bawah}${atas}</msubsup>`;
    if (bawah) return `<msub>${dasar}${bawah}</msub>`;
    if (atas) return `<msup>${dasar}${atas}</msup>`;
    return dasar;
  }
  function urutan(akhir) {                                 // deretan token sampai karakter 'akhir'
    let hasil = '';
    while (i < s.length && s[i] !== akhir) { const t = token(); if (t) hasil += lekatkan(t); }
    return `<mrow>${hasil}</mrow>`;
  }
  function teksMentah() {                                  // isi {...} apa adanya (untuk \mathrm dan sejenisnya)
    const j = s.indexOf('}', i), t = s.slice(i + 1, j);
    i = j + 1;
    return t;
  }
  function token() {
    const c = s[i];
    if (c === ' ') { i++; return ''; }
    if (c === '{') { i++; const r = urutan('}'); i++; return r; }
    if (c === '\\') {                                      // perintah LaTeX
      i++;
      let n = '';
      if (huruf(s[i])) while (huruf(s[i])) n += s[i++]; else n = s[i++];
      if (n === 'frac') { const a = argumen(), b = argumen(); return `<mfrac>${a}${b}</mfrac>`; }
      if (n === 'sqrt') return `<msqrt>${argumen()}</msqrt>`;
      if (n === 'mathrm' || n === 'operatorname') return `<mi>${teksMentah()}</mi>`;
      if (n === 'mathbb') return `<mi mathvariant="double-struck">${teksMentah()}</mi>`;
      if (/^(big|Big|bigg)$/.test(n)) return `<mo stretchy="false">${esc(s[i++])}</mo>`;
      if (n === ',' || n === '!') return spasi(0.17);
      if (n === ';' || n === ' ') return spasi(0.28);
      if (NAMA_FUNGSI.includes(n)) return `<mi>${n}</mi>${spasi(0.17)}`;
      if (YUNANI[n]) return `<mi>${YUNANI[n]}</mi>`;
      if (SIMBOL[n]) return `<mo>${esc(SIMBOL[n])}</mo>`;
      return `<mi>${n}</mi>`;
    }
    if (/[0-9.]/.test(c)) { let t = ''; while (/[0-9.]/.test(s[i] || '')) t += s[i++]; return `<mn>${t}</mn>`; }
    i++;
    if (huruf(c)) return `<mi>${c}</mi>`;
    return `<mo${/[()\[\]|]/.test(c) ? ' stretchy="false"' : ''}>${esc(c === '-' ? '−' : c)}</mo>`;
  }
  // .mw = pembungkus yang membuat rumus panjang bisa digeser ke samping, bukan keluar dari kartu
  return `<span class="mw"><math displaystyle="true">${urutan()}</math></span>`;
}

// Siapkan teks rumus: minus Unicode -> '-', dan 1×10⁻⁸ -> 1\times10^{-8}
const siapkanTeks = t => t.replace(/−/g, '-')
  .replace(/×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, e) => '\\times10^{' + [...e].map(c => BALIK_SUPER[c]).join('') + '}');

// Ubah semua $...$ di dalam string HTML menjadi rumus. Bila gagal, teks aslinya dibiarkan.
const render = html => html.replace(/\$([^$]+)\$/g, (_, t) => {
  try { return tex(siapkanTeks(t)); } catch (e) { return t; }
});

// Elemen-elemen ini otomatis merender rumus setiap kali innerHTML-nya diisi.
// (Elemen statis di index.html yang berkelas "tx" dirender sekali saat inisialisasi, bagian 12.)
const ELEMEN_RUMUS = ['eq', 'term', 't1', 't2', 't3', 'kt', 'qq', 'qo', 'qx', 'neq', 'ni', 'nt'];
const SIFAT_INNER_HTML = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
ELEMEN_RUMUS.forEach(id => {
  const el = $(id);
  Object.defineProperty(el, 'innerHTML', {
    set(v) { SIFAT_INNER_HTML.set.call(el, render(v)); },
    get() { return SIFAT_INNER_HTML.get.call(el); }
  });
});

// Daftar legenda di bawah grafik: [warna, jenis, htmlPenjelasan]; jenis '' = garis, 'd' = putus, 'q' = titik.
function isiLegenda(id, daftar) {
  $(id).innerHTML = render(daftar.map(([c, t, s]) =>
    `<div><i class="${t}" style="--c:${c}"></i><span>${s}</span></div>`).join(''));
}


/* === 4. MODEL MATEMATIKA ============================================ */

/* Solusi persamaan homogen Ay''+By'+Cy=0 dengan y(0)=y0, y'(0)=v0.
   Mengembalikan objek:
     k        = kasus (1: dua akar real berbeda, 2: akar kembar, 3: akar kompleks)
     a, b     = akar (kasus 1), a (kasus 2), a = alfa dan b = beta (kasus 3)
     f1, f2   = solusi dasar; p1,p2 = turunan pertama; q1,q2 = turunan kedua (semua EKSAK/analitik)
     c1, c2   = konstanta dari syarat awal
     f, fp, fpp = solusi dan turunannya: f = c1*f1 + c2*f2 */
function hitungModel({ A, B, C, y0, v0 }) {
  const D = B * B - 4 * A * C;
  const toleransi = 1e-12 * (B * B + Math.abs(4 * A * C));   // D dianggap nol bila lebih kecil dari ini (relatif)
  const e = Math.exp, cos = Math.cos, sin = Math.sin;
  let k, a, b = 0, c1, c2, f1, f2, p1, p2, q1, q2;

  if (D > toleransi) {                                       // kasus 1: dua akar real berbeda
    k = 1;
    // Rumus kuadrat STABIL: hitung akar yang besar dulu (tanpa mengurangkan dua bilangan hampir sama),
    // lalu akar kecil dari rumus Vieta r1*r2 = C/A. Mencegah akar kecil "hilang" menjadi 0.
    const akarD = Math.sqrt(D), tanda = B >= 0 ? 1 : -1;
    const akarBesar = (-B - tanda * akarD) / (2 * A);
    const akarKecil = C / (A * akarBesar);
    [a, b] = [akarBesar, akarKecil].sort((u, v) => u - v);
    c2 = (v0 - a * y0) / (b - a);
    c1 = y0 - c2;
    f1 = x => e(a * x);        f2 = x => e(b * x);
    p1 = x => a * e(a * x);    p2 = x => b * e(b * x);
    q1 = x => a * a * e(a * x); q2 = x => b * b * e(b * x);
  } else if (D >= -toleransi) {                              // kasus 2: akar kembar
    k = 2;
    a = -B / (2 * A);
    c1 = y0;
    c2 = v0 - a * y0;
    f1 = x => e(a * x);                 f2 = x => x * e(a * x);
    p1 = x => a * e(a * x);             p2 = x => (1 + a * x) * e(a * x);
    q1 = x => a * a * e(a * x);         q2 = x => (2 * a + a * a * x) * e(a * x);
  } else {                                                   // kasus 3: akar kompleks a ± b i
    k = 3;
    a = -B / (2 * A);
    b = Math.sqrt(-D) / (2 * Math.abs(A));
    c1 = y0;
    c2 = (v0 - a * y0) / b;
    f1 = x => e(a * x) * cos(b * x);    f2 = x => e(a * x) * sin(b * x);
    p1 = x => e(a * x) * (a * cos(b * x) - b * sin(b * x));
    p2 = x => e(a * x) * (a * sin(b * x) + b * cos(b * x));
    q1 = x => e(a * x) * ((a * a - b * b) * cos(b * x) - 2 * a * b * sin(b * x));
    q2 = x => e(a * x) * ((a * a - b * b) * sin(b * x) + 2 * a * b * cos(b * x));
  }
  // Buang derau pembulatan (misal 1e-16) pada konstanta; nilai kecil yang sungguhan (1e-8) tetap dipertahankan.
  const bersih = 1e-12 * (Math.abs(y0) + Math.abs(v0) + 1);
  if (Math.abs(c1) < bersih) c1 = 0;
  if (Math.abs(c2) < bersih) c2 = 0;
  return {
    A, B, C, y0, v0, D, k, a, b, c1, c2, f1, f2, p1, p2, q1, q2,
    f: x => c1 * f1(x) + c2 * f2(x),
    fp: x => c1 * p1(x) + c2 * p2(x),
    fpp: x => c1 * q1(x) + c2 * q2(x)
  };
}

/* Persamaan tak homogen Ay''+By'+Cy = F cos(wx) dengan y(0)=y0, y'(0)=v0.
   Solusi khusus yp dicari dengan koefisien tak tentu; yh dari hitungModel dengan syarat awal yang disesuaikan.
   Bentuk amplitudo-fase: yp = R cos(wx − delta), R = F/sqrt(Delta), tan(delta) = Bw/(C − Aw²). */
function hitungTakHomogen({ A, B, C, F, w, y0, v0 }) {
  const statis = w < 1e-9;                                    // w = 0: gaya konstan
  const d = C - A * w * w, Delta = d * d + B * B * w * w;
  const resonansi = !statis && B === 0 && Math.abs(d) < 1e-9 * (Math.abs(C) + 1);   // B = 0 dan w = w0
  let P = 0, Q = 0, yp, yq;                                   // yq = turunan yp
  if (statis) {
    P = F / C;
    yp = () => P;
    yq = () => 0;
  } else if (resonansi) {                                     // tebakan dikalikan x: yp = Q x sin(wx)
    Q = F / (2 * A * w);
    yp = x => Q * x * Math.sin(w * x);
    yq = x => Q * (Math.sin(w * x) + w * x * Math.cos(w * x));
  } else {
    const r = Delta > 0 ? 1 / Delta : 0;
    P = F * d * r;
    Q = F * B * w * r;
    yp = x => P * Math.cos(w * x) + Q * Math.sin(w * x);
    yq = x => w * (Q * Math.cos(w * x) - P * Math.sin(w * x));
  }
  const hm = hitungModel({ A, B, C, y0: y0 - yp(0), v0: v0 - yq(0) });
  const w0 = Math.sqrt(C / A);
  const wPuncak2 = C / A - B * B / (2 * A * A);               // kuadrat frekuensi puncak kurva R(w)
  return {
    A, B, C, F, w, y0, v0, d, Delta, resonansi, statis, P, Q, yp, yq, hm, w0,
    delta: Math.atan2(B * w, d),
    R: statis ? F / C : resonansi ? Infinity : F / Math.sqrt(Delta),
    wPuncak: wPuncak2 > 0 ? Math.sqrt(wPuncak2) : 0,
    zeta: B / (2 * Math.sqrt(A * C)),
    f: x => hm.f(x) + yp(x),
    g: x => F * Math.cos(w * x)
  };
}


/* === 5. PENJELASAN (teks solver dan arti fisis) ===================== */

const bagian = (judul, isi) => `<div class="st"><b>${judul}</b><br>${isi}</div>`;

/* Rumus-rumus siap tampil untuk satu model: persamaan karakteristik (pk), akar (rt), Wronskian (W),
   solusi umum (gen), solusi khusus (sp), rumus konstanta (cs). genx dan spx = ekspresinya saja (tanpa "y=" dan tanda $). */
function rumus(o) {
  const { A, B, C, k, a, b, c1, c2 } = o;
  const w = t => `$${t}$`;
  const bb = kaliX(b);
  const pk = w(`${koefDepan(A)}r^2${sukuTanda(B, 'r')}${sukuTanda(C, '', 1)}=0`);
  let rt, W, genx, spx, cs;
  if (k === 1) {
    rt = w(String.raw`r_1=${angka(a)},\ r_2=${angka(b)}`) + ' (dua akar real berbeda)';
    W = w(String.raw`W=(b-a)e^{(a+b)x}=${jumlahSuku([[b - a, eksp(a + b)]])}\neq0`);
    genx = `c_1${eksp(a)}+c_2${eksp(b)}`;
    spx = jumlahSuku([[c1, eksp(a)], [c2, eksp(b)]]);
    cs = w(String.raw`c_2=\frac{y'(0)-a\,y(0)}{b-a}=${angka(c2)},\ c_1=y(0)-c_2=${angka(c1)}`);
  } else if (k === 2) {
    rt = w(`r_1=r_2=${angka(a)}`) + ' (akar kembar)';
    W = w(String.raw`W=e^{2ax}=${eksp(2 * a) || '1'}\neq0`);
    genx = String.raw`(c_1+c_2x)${eksp(a)}`;
    spx = jumlahSuku([[c1, eksp(a)], [c2, 'x' + eksp(a)]]);
    cs = w(String.raw`c_1=y(0)=${angka(c1)},\ c_2=y'(0)-a\,y(0)=${angka(c2)}`);
  } else {
    const f = eksp(a);
    const suku = [[c1, String.raw`\cos ` + bb], [c2, String.raw`\sin ` + bb]];
    const banyak = suku.filter(([n]) => bulat(n) !== 0).length;
    rt = w(String.raw`r=${bulat(a) === 0 ? '' : angka(a)}\pm ${bulat(b) === 1 ? '' : angka(b)}i`) + ' (akar kompleks sekawan)';
    W = w(String.raw`W=\beta e^{2\alpha x}=${jumlahSuku([[b, eksp(2 * a)]])}\neq0`);
    genx = String.raw`${f}(c_1\cos ${bb}+c_2\sin ${bb})`;
    spx = banyak > 1 && f ? `${f}(${jumlahSuku(suku)})` : jumlahSuku(suku.map(([n, s]) => [n, f + s]));
    cs = w(String.raw`c_1=y(0)=${angka(c1)},\ c_2=\frac{y'(0)-\alpha\,y(0)}{\beta}=${angka(c2)}`);
  }
  return { pk, rt, W, gen: w('y=' + genx), sp: w('y=' + spx), cs, genx, spx };
}

/* Penjelasan fisis berdasarkan nilai A, B, C dan kasus. Dibaca sebagai sistem massa-pegas-peredam. */
function penjelasanFisis(o) {
  const { A, B, C, k, a, b } = o;
  const judul = 'Arti fisis';
  if (!(A > 0 && C > 0)) {
    return bagian(judul, String.raw`Sistem massa-pegas biasa memiliki $A\gt0$ dan $C\gt0$. Nilai $A$ atau $C$ yang negatif tidak bisa dibaca sebagai pegas pasif: $C\lt0$ berarti gaya yang menjauhkan benda dari posisi seimbang (seperti bandul yang berdiri terbalik), sehingga solusinya membesar dengan sendirinya. Hasil matematikanya tetap benar, hanya tafsir fisisnya berbeda.`);
  }
  const w0 = Math.sqrt(C / A), zeta = B / (2 * Math.sqrt(A * C));
  let h = String.raw`Bacalah sebagai balok bermassa $A=${angka(A)}$ pada pegas berkekakuan $C=${angka(C)}$ dengan peredam $B=${angka(B)}$. Bila peredamnya dilepas, balok berayun dengan frekuensi alami $\omega_0=\sqrt{C/A}=${angka(w0)}$. Rasio redaman $\zeta=\frac{B}{2\sqrt{AC}}=${angka(zeta)}$ membandingkan redaman sebenarnya dengan redaman kritis; $D\lt0$, $D=0$, $D\gt0$ sama dengan $\zeta\lt1$, $\zeta=1$, $\zeta\gt1$.<br>`;
  if (B < 0) {
    h += String.raw`Karena $B\lt0$ (redaman negatif), peredam justru menyuntikkan energi ke sistem, sehingga simpangan membesar. Ini tidak terjadi pada peredam pasif biasa.`;
  } else if (k === 1) {
    h += String.raw`<b>Redaman berlebih ($\zeta\gt1$):</b> gesekan lebih kuat dari yang dibutuhkan untuk berayun, seperti sendok yang diaduk di madu atau pintu hidrolik yang menutup pelan. Balok kembali ke posisi seimbang tanpa berayun. Bagian gerak yang paling lambat meluruh dengan konstanta waktu $\tau=1/|b|=${angka(1 / Math.abs(b))}$; setelah waktu sebesar itu simpangan tinggal sekitar 37%.`;
  } else if (k === 2) {
    h += String.raw`<b>Redaman kritis ($\zeta=1$):</b> tepat di batas antara berayun dan merayap. Balok kembali ke posisi seimbang paling cepat tanpa ayunan berlebih, itulah sebabnya peredam kejut mobil dan pintu otomatis dirancang mendekati kondisi ini. Konstanta waktu peluruhannya $\tau=1/|a|=${bulat(a) === 0 ? 'tak hingga' : angka(1 / Math.abs(a))}$.`;
  } else if (B === 0) {
    h += String.raw`<b>Tanpa redaman ($B=0$):</b> tidak ada gesekan yang membuang energi, sehingga balok berayun selamanya dengan amplitudo tetap (gerak harmonik sederhana) pada frekuensi $\omega_0=${angka(w0)}$ dan periode $T=2\pi/\omega_0=${angka(2 * Math.PI / w0)}$.`;
  } else {
    h += String.raw`<b>Redaman kurang ($\zeta\lt1$):</b> balok berayun sambil mengecil, seperti bandul, senar gitar, atau garpu tala. Frekuensi ayunan teredam $\omega_d=\beta=${angka(b)}$ sedikit lebih kecil dari $\omega_0$, dengan periode $T=2\pi/\omega_d=${angka(2 * Math.PI / b)}$. Amplitudonya mengecil mengikuti $e^{\alpha x}$ dengan konstanta waktu $\tau=1/|\alpha|=2A/B=${angka(1 / Math.abs(a))}$: setelah satu $\tau$ amplitudo tinggal sekitar 37%.`;
  }
  h += String.raw`<br>Posisi awal $y(0)$ dan kecepatan awal $y'(0)$ menentukan seberapa besar tiap pola gerak dipakai; setelah dilepas tidak ada dorongan lain.`;
  return bagian(judul, h);
}

/* Solver homogen langkah demi langkah. adaSyaratAwal = true bila ada y(0), y'(0). */
function langkah(o, adaSyaratAwal) {
  const { A, B, C, y0, v0, D, k, a, b, c1, c2 } = o;
  const akar = Math.sqrt, R_ = rumus(o), bb = kaliX(b), ev = n => eksp(n) || '1';
  const W0 = o.f1(0) * o.p2(0) - o.f2(0) * o.p1(0);          // W(0) = f1(0) f2'(0) − f2(0) f1'(0)
  let h = '';

  h += bagian('1. Baca persamaannya', String.raw`Bandingkan $Ay''+By'+Cy=0$ dengan soal ${persamaan(A, B, C)} sehingga $A=${angka(A)}$, $B=${angka(B)}$, $C=${angka(C)}$.`
    + (adaSyaratAwal ? String.raw` Syarat awalnya $y(0)=${angka(y0)}$ dan $y'(0)=${angka(v0)}$.` : ''));

  h += bagian('2. Ubah menjadi persamaan karakteristik', String.raw`Misalkan $y=e^{rx}$, maka $y'=r\,e^{rx}$ dan $y''=r^2e^{rx}$. Substitusi: $Ar^2e^{rx}+Br\,e^{rx}+Ce^{rx}=0$, lalu faktorkan $e^{rx}$ menjadi $(Ar^2+Br+C)\,e^{rx}=0$. Karena $e^{rx}\neq0$, yang perlu diselesaikan hanya<br>${R_.pk}`);

  h += bagian('3. Hitung diskriminan', String.raw`$D=B^2-4AC=(${angka(B)})^2-4(${angka(A)})(${angka(C)})=${angka(B * B)}-(${angka(4 * A * C)})=${angka(D)}$ ${lencanaKasus(k)}<br>`
    + [0, String.raw`Karena $D\gt0$, ada dua akar real yang berbeda.`, String.raw`Karena $D=0$, ada satu akar real kembar.`, String.raw`Karena $D\lt0$, akarnya bilangan kompleks sekawan.`][k]);

  // Langkah 4: akar. Bila B² jauh lebih besar dari 4AC, rumus kuadrat biasa mengurangkan dua bilangan hampir sama
  // sehingga angka penting hilang; dalam kasus itu ditampilkan rumus stabil (Vieta).
  let teksAkar;
  if (k === 1) {
    const berisiko = Math.abs(4 * A * C) < 1e-4 * B * B;
    if (berisiko) {
      const tanda = B >= 0 ? 1 : -1, rBesar = (-B - tanda * akar(D)) / (2 * A), rKecil = C / (A * rBesar);
      teksAkar = String.raw`Karena $B^2\gg4AC$, rumus kuadrat biasa mengurangkan dua bilangan yang hampir sama sehingga angka pentingnya hilang. Dipakai rumus stabil: akar yang besar dulu, $r=\frac{-B-\operatorname{sgn}(B)\sqrt{D}}{2A}=${angka(rBesar)}$, lalu akar yang kecil dari rumus Vieta $r_1r_2=\frac{C}{A}$, yaitu $r=\frac{C}{A\cdot(${angka(rBesar)})}=${angka(rKecil)}$.<br>Jadi $r_1=${angka(a)}$ dan $r_2=${angka(b)}$.`;
    } else {
      teksAkar = String.raw`Rumus kuadrat: $r=\frac{-B\pm\sqrt{D}}{2A}=\frac{-(${angka(B)})\pm\sqrt{${angka(D)}}}{2(${angka(A)})}=\frac{${angka(-B)}\pm${angka(akar(D))}}{${angka(2 * A)}}$<br>Jadi $r_1=${angka(a)}$ dan $r_2=${angka(b)}$.`;
    }
  } else if (k === 2) {
    teksAkar = String.raw`Akar kembar: $r=\frac{-B}{2A}=\frac{${angka(-B)}}{${angka(2 * A)}}=${angka(a)}$.<br>Jadi $r_1=r_2=${angka(a)}$.`;
  } else {
    teksAkar = String.raw`$\sqrt{D}=\sqrt{${angka(D)}}=\sqrt{${angka(-D)}}\,i$, sehingga $r=\alpha\pm\beta i$ dengan<br>$\alpha=\frac{-B}{2A}=${angka(a)}$ dan $\beta=\frac{\sqrt{-D}}{2|A|}=${angka(b)}$.`;
  }
  h += bagian('4. Cari akar-akarnya', teksAkar);

  // Langkah 5: himpunan fundamental + Wronskian + pemeriksaan dengan Teorema Abel
  const abel = String.raw`<br>Teorema Abel (pemeriksaan): $W'=-\frac{B}{A}W$, sehingga $W(x)=W(0)\,e^{-\frac{B}{A}x}$. Di sini $W(0)=f_1(0)f_2'(0)-f_2(0)f_1'(0)=${angka(W0)}$ dan $-\frac{B}{A}=${angka(-B / A)}$, yaitu $W(x)=${jumlahSuku([[W0, eksp(-B / A)]])}$, sama dengan hasil di atas. Karena $W(0)\neq0$, $W$ tidak pernah nol di titik mana pun, jadi $f_1,f_2$ bebas linear dan membentuk himpunan fundamental (basis ruang solusi).`;
  let isi5;
  if (k === 1) {
    isi5 = String.raw`Dua akar real berbeda memberi dua solusi dasar $f_1=e^{r_1x}=${ev(a)}$ dan $f_2=e^{r_2x}=${ev(b)}$.<br>$W=f_1f_2'-f_2f_1'=e^{r_1x}\cdot r_2e^{r_2x}-e^{r_2x}\cdot r_1e^{r_1x}=(r_2-r_1)\,e^{(r_1+r_2)x}=${jumlahSuku([[b - a, eksp(a + b)]])}\neq0$.`;
  } else if (k === 2) {
    isi5 = String.raw`Akar kembar hanya memberi satu solusi, $f_1=e^{rx}=${ev(a)}$. Solusi kedua dicari dengan reduksi orde d'Alembert: misalkan $y=v(x)\,e^{rx}$. Substitusi menghasilkan $e^{rx}\big[Av''+(2Ar+B)v'+(Ar^2+Br+C)v\big]=0$. Karena $r=-\frac{B}{2A}$ akar ganda, $2Ar+B=0$ dan $Ar^2+Br+C=0$, sehingga tersisa $Av''=0$, yaitu $v=c_1+c_2x$. Jadi $f_2=x\,e^{rx}=${jumlahSuku([[1, 'x' + eksp(a)]])}$.<br>$W=f_1f_2'-f_2f_1'=e^{rx}(1+rx)e^{rx}-x\,e^{rx}\cdot r\,e^{rx}=e^{2rx}=${ev(2 * a)}\neq0$.`;
  } else {
    isi5 = String.raw`Rumus Euler $e^{i\theta}=\cos\theta+i\sin\theta$ mengubah $e^{(\alpha\pm\beta i)x}$ menjadi dua solusi real: $f_1=e^{\alpha x}\cos\beta x=${eksp(a)}\cos ${bb}$ dan $f_2=e^{\alpha x}\sin\beta x=${eksp(a)}\sin ${bb}$.<br>$W=f_1f_2'-f_2f_1'=\beta\,e^{2\alpha x}=${jumlahSuku([[b, eksp(2 * a)]])}\neq0$.`;
  }
  h += bagian('5. Himpunan fundamental dan uji Wronskian', isi5 + abel);

  h += bagian('6. Tulis solusi umum', String.raw`Solusi umum adalah kombinasi linear dari himpunan fundamental:<br>${R_.gen}`);

  if (adaSyaratAwal) {
    let isi7;
    if (k === 1) {
      isi7 = String.raw`Turunkan: $y'=(${angka(a)})c_1${eksp(a)}+(${angka(b)})c_2${eksp(b)}$. Pada $x=0$ nilai $e^0=1$, sehingga<br>$c_1+c_2=${angka(y0)}$ dan $(${angka(a)})c_1+(${angka(b)})c_2=${angka(v0)}$.<br>Dari persamaan pertama $c_1=${angka(y0)}-c_2$. Masukkan ke persamaan kedua:<br>$c_2=\frac{${angka(v0)}-(${angka(a)})(${angka(y0)})}{${angka(b)}-(${angka(a)})}=${angka(c2)}$, lalu $c_1=${angka(y0)}-(${angka(c2)})=${angka(c1)}$.`;
    } else if (k === 2) {
      isi7 = String.raw`Turunkan: $y'=\big(c_2+(${angka(a)})c_1+(${angka(a)})c_2x\big)${eksp(a)}$. Pada $x=0$:<br>$c_1=${angka(y0)}$ dan $c_2+(${angka(a)})c_1=${angka(v0)}$.<br>Maka $c_2=${angka(v0)}-(${angka(a)})(${angka(y0)})=${angka(c2)}$.`;
    } else {
      isi7 = String.raw`Turunkan dengan aturan perkalian: $y'=e^{\alpha x}\big[(\alpha c_1+\beta c_2)\cos\beta x+(\alpha c_2-\beta c_1)\sin\beta x\big]$. Pada $x=0$:<br>$c_1=${angka(y0)}$ dan $(${angka(a)})c_1+(${angka(b)})c_2=${angka(v0)}$.<br>Maka $c_2=\frac{${angka(v0)}-(${angka(a)})(${angka(y0)})}{${angka(b)}}=${angka(c2)}$.`;
    }
    h += bagian('7. Gunakan syarat awal untuk mencari $c_1$ dan $c_2$', isi7);
    h += `<div class="st" style="color:${WARNA.kasus[k]}"><b>8. Solusi khusus (jawaban akhir)</b><br>${R_.sp}</div>`;

    // Langkah 9: cek JUJUR. Dihitung dari angka yang benar-benar tertulis pada jawaban (sudah dibulatkan tampilan),
    // supaya hasil cek tidak "berbohong" bila ada suku yang terbuang atau terbulatkan.
    const d1 = bulat(c1), d2 = bulat(c2), da = bulat(a), db = bulat(b);
    const yTampil = k === 1 ? d1 + d2 : d1;
    const vTampil = k === 2 ? d2 + da * d1 : da * d1 + db * d2;
    const cocok = (x, target) => Math.abs(x - target) <= 2e-3 * Math.max(1, Math.abs(target));
    const eksakCocok = cocok(o.f(0), y0) && cocok(o.fp(0), v0);
    let isi9 = String.raw`Dihitung dari angka yang tertulis pada jawaban: $y(0)=${angka(yTampil)}$ (target $${angka(y0)}$) dan $y'(0)=${angka(vTampil)}$ (target $${angka(v0)}$).`;
    if (cocok(yTampil, y0) && cocok(vTampil, v0)) {
      isi9 += ' Keduanya cocok, jadi jawabannya benar.';
    } else if (eksakCocok) {
      isi9 += String.raw` Ada selisih kecil karena angka pada jawaban dibulatkan ke ${ANGKA_PENTING} angka penting. Dengan angka eksak, $y(0)=${angka(o.f(0))}$ dan $y'(0)=${angka(o.fp(0))}$ cocok dengan target.`;
    } else {
      isi9 += ' Tidak cocok. Periksa kembali perhitungan atau coba nilai yang lebih kecil.';
    }
    h += bagian('9. Cek hasil', isi9);
  } else {
    h += `<div class="st" style="color:${WARNA.kasus[k]}"><b>7. Jawaban akhir</b><br>Tanpa syarat awal, $c_1$ dan $c_2$ dibiarkan sebagai konstanta sembarang, jadi jawabannya adalah solusi umum pada langkah 6:<br>${R_.gen}</div>`;
  }

  // Arti hasil secara umum
  let arti;
  if (k === 1) arti = a < 0 && b < 0 ? 'Kedua eksponen negatif, jadi solusi meluruh menuju 0 tanpa berosilasi.' : a > 0 || b > 0 ? 'Ada eksponen positif, jadi solusi membesar tanpa batas.' : 'Ada eksponen nol, jadi solusi mendekati nilai konstan.';
  else if (k === 2) arti = a < 0 ? 'Eksponen negatif, jadi solusi meluruh menuju 0 tanpa berosilasi.' : a > 0 ? 'Eksponen positif, jadi solusi membesar tanpa batas.' : 'Eksponen nol: solusi berupa garis lurus (c₁ + c₂x).';
  else arti = (a < 0 ? 'Gelombang yang amplitudonya mengecil (meluruh).' : a > 0 ? 'Gelombang yang amplitudonya membesar.' : 'Gelombang dengan amplitudo tetap.') + ` Periode osilasi = 2π/β = ${angka(2 * Math.PI / b)}.`;
  h += `<div class="st"><b>Arti hasilnya.</b> ${arti}</div>`;
  return h + penjelasanFisis(o);
}

/* Penjelasan fisis untuk tab tak homogen. T = hasil hitungTakHomogen. */
function penjelasanFisisTakHomogen(T) {
  const { A, B, C, F, w, resonansi, statis, R, delta, w0, wPuncak, zeta } = T;
  let h = String.raw`Bayangkan balok pada pegas yang didorong secara berulang: $F_0=${angka(F)}$ adalah dorongan maksimum dan $\omega=${angka(w)}$ seberapa cepat arah dorongan berganti. Frekuensi alami sistem $\omega_0=\sqrt{C/A}=${angka(w0)}$, rasio redaman $\zeta=${angka(zeta)}$.<br>`;
  if (statis) {
    h += String.raw`<b>Dorongan konstan ($\omega=0$):</b> seperti menahan balok dengan tangan pada gaya tetap. Tidak ada getaran paksa; posisi seimbang saja yang bergeser sejauh $F_0/C=${angka(R)}$, dan gerak bebas $y_h$ bergerak di sekitar posisi baru itu.`;
    return bagian('Arti fisis', h);
  }
  if (resonansi) {
    h += String.raw`<b>Resonansi:</b> dorongan diberikan tepat searah dengan gerak alami, seperti mendorong ayunan tepat pada irama ayunannya. Setiap dorongan menambah energi dan tanpa gesekan tidak ada yang membuangnya, sehingga amplitudo membesar linear, $\frac{F_0}{2A\omega}\,x=${angka(F / (2 * A * w))}\,x$. Pada benda nyata, pegas akhirnya patah atau gesekan kecil membatasi amplitudo; model linear ini tidak berlaku lagi untuk simpangan yang sangat besar.`;
  } else if (B > 0) {
    h += String.raw`<b>Transien dan keadaan tunak:</b> gerak awal $y_h$ meluruh dengan konstanta waktu $\tau=2A/B=${angka(2 * A / B)}$ sehingga sistem lama-lama hanya mengikuti gaya luar dengan amplitudo tetap $R=\frac{F_0}{\sqrt{\Delta}}=${angka(R)}$.<br>`
      + String.raw`<b>Fase:</b> respons tertinggal dari gaya sebesar $\delta=${angka(delta)}$ rad. Pada frekuensi rendah ($\omega\ll\omega_0$) balok hampir sefase dengan gaya ($\delta\approx0$); tepat di $\omega_0$ tertinggal seperempat siklus ($\delta=\pi/2$); pada frekuensi tinggi ($\omega\gg\omega_0$) berlawanan fase ($\delta\to\pi$).<br>`
      + (wPuncak > 0 ? String.raw`<b>Puncak kurva resonansi:</b> amplitudo paling besar terjadi di $\omega\approx${angka(wPuncak)}$, sedikit di bawah $\omega_0$ karena redaman. Makin kecil $B$, makin tinggi dan sempit puncaknya (kualitas $Q\approx\frac{\sqrt{AC}}{B}=${angka(Math.sqrt(A * C) / B)}$).` : String.raw`Redaman cukup besar sehingga kurva amplitudo tidak punya puncak: makin pelan makin besar, tanpa resonansi.`);
  } else {
    h += String.raw`<b>Tanpa redaman:</b> gerak bebas $y_h$ tidak meluruh, sehingga bertumpang tindih dengan gerak paksa $y_p$. Dua getaran berfrekuensi hampir sama membentuk <b>layangan</b> (amplitudo naik turun), seperti dua garpu tala yang sedikit berbeda nada. Makin dekat $\omega$ ke $\omega_0=${angka(w0)}$, makin besar amplitudo respons $R=${angka(R)}$.`;
  }
  h += String.raw`<br><b>Analogi:</b> pada rangkaian radio, $\omega_0$ diatur (menala) agar sama dengan frekuensi stasiun; pada gedung atau jembatan, perancang menghindari gaya berulang pada $\omega_0$ struktur; pada suspensi kendaraan, jalan bergelombang berirama bisa membuat kendaraan terguncang hebat bila iramanya mendekati $\omega_0$.`;
  return bagian('Arti fisis', h);
}

/* Solver tak homogen langkah demi langkah. T = hasil hitungTakHomogen. */
function langkahTakHomogen(T) {
  const { A, B, C, F, w, d, Delta, resonansi, statis, P, Q, hm, yp, yq, y0, v0 } = T;
  const H = hitungModel({ A, B, C, y0: 0, v0: 0 }), rH = rumus(H), rS = rumus(hm), sn = kaliX(w);
  const g = statis ? angka(F) : jumlahSuku([[F, String.raw`\cos ` + sn]]);
  const ypT = statis ? angka(P) : resonansi ? jumlahSuku([[Q, String.raw`x\sin ` + sn]])
    : jumlahSuku([[P, String.raw`\cos ` + sn], [Q, String.raw`\sin ` + sn]]);
  // Gabungkan dua ekspresi: tanpa kurung bila yp hanya satu suku, dengan kurung besar bila lebih.
  const gabung = (a, b) => {
    if (a === '0') return b;
    if (b === '0') return a;
    const satuSuku = !/ [+−] /.test(b);
    return satuSuku ? (b[0] === '−' ? a + ' − ' + b.slice(1) : a + ' + ' + b) : String.raw`${a}+\big(${b}\big)`;
  };
  let h = '';
  h += bagian('1. Bentuk soal', String.raw`$Ay''+By'+Cy=g(x)$ dengan $A=${angka(A)}$, $B=${angka(B)}$, $C=${angka(C)}$, $g(x)=${g}$, $y(0)=${angka(y0)}$, $y'(0)=${angka(v0)}$.<br>Solusinya berbentuk $y=y_h+y_p$: $y_h$ solusi homogen (ruas kanan dianggap 0) dan $y_p$ satu solusi khusus untuk ruas kanan $g(x)$.`);
  h += bagian('2. Cari $y_h$ (bagian homogen)', String.raw`Persamaan karakteristik: ${rH.pk}<br>$D=${angka(H.D)}$, akar: ${rH.rt}<br>Jadi ${rH.gen.replace('$y=', '$y_h=')}`);
  h += bagian('3. Tebak bentuk $y_p$ (koefisien tak tentu)', statis
    ? String.raw`Karena $\omega=0$, gaya luar konstan: $g(x)=F_0$. Tebak $y_p=K$ (konstanta), sehingga $y_p'=y_p''=0$ dan persamaan menjadi $CK=F_0$.`
    : resonansi
      ? String.raw`Aturan modifikasi: jika mode gaya luar ($e^{i\omega x}$) berimpit dengan akar karakteristik yang berulang $s$ kali ($s\in\{0,1,2\}$), tebakan dikalikan $x^s$. Di sini $B=0$ dan $\omega=\omega_0$ membuat tebakan $P\cos\omega x+Q\sin\omega x$ sudah solusi homogen ($s=1$), sehingga $y_p=x\,(P\cos\omega x+Q\sin\omega x)$.`
      : String.raw`Karena $g(x)=F_0\cos\omega x$ dan $\pm i\omega$ bukan akar karakteristik ($s=0$), tebak $y_p=P\cos\omega x+Q\sin\omega x$. Turunannya $y_p'=-P\omega\sin\omega x+Q\omega\cos\omega x$ dan $y_p''=-P\omega^2\cos\omega x-Q\omega^2\sin\omega x$.`);
  h += bagian('4. Cari konstanta tebakan', statis
    ? String.raw`$K=\frac{F_0}{C}=${angka(P)}$.`
    : resonansi
      ? String.raw`Substitusi ke persamaan (dengan $B=0$ dan $C=A\omega^2$) menyisakan $2A\omega\,(Q\cos\omega x-P\sin\omega x)=F_0\cos\omega x$. Maka $P=0$ dan $Q=\frac{F_0}{2A\omega}=${angka(Q)}$.`
      : String.raw`Substitusi ke persamaan lalu samakan koefisien $\cos\omega x$ dan $\sin\omega x$:<br>$(C-A\omega^2)P+B\omega Q=F_0$ dan $-B\omega P+(C-A\omega^2)Q=0$.<br>Dengan angka: $${angka(d)}P${sukuTanda(B * w, 'Q')}=${angka(F)}$ dan $${angka(-B * w)}P${sukuTanda(d, 'Q')}=0$.<br>$\Delta=(C-A\omega^2)^2+(B\omega)^2=${angka(Delta)}$, sehingga $P=\frac{F_0(C-A\omega^2)}{\Delta}=${angka(P)}$ dan $Q=\frac{F_0B\omega}{\Delta}=${angka(Q)}$.<br>Bentuk amplitudo-fase: $y_p=R\cos(\omega x-\delta)$ dengan $R=\frac{F_0}{\sqrt{\Delta}}=${angka(T.R)}$ dan $\tan\delta=\frac{B\omega}{C-A\omega^2}$, yaitu $\delta=${angka(T.delta)}$ rad.`);
  h += bagian('5. Solusi umum', String.raw`$y_p=${ypT}$<br>$y=y_h+y_p=${gabung(rH.genx, ypT)}$`);
  h += bagian('6. Syarat awal', String.raw`$y_p(0)=${angka(yp(0))}$ dan $y_p'(0)=${angka(yq(0))}$, sehingga $y_h(0)=y(0)-y_p(0)=${angka(hm.y0)}$ dan $y_h'(0)=y'(0)-y_p'(0)=${angka(hm.v0)}$. Dengan rumus yang sama seperti di tab Lab diperoleh $c_1=${angka(hm.c1)}$ dan $c_2=${angka(hm.c2)}$.`);
  h += `<div class="st" style="color:${WARNA.hijau}"><b>7. Jawaban akhir</b><br>$y_h=${rS.spx}$<br>$y_p=${ypT}$<br>$y=y_h+y_p=${gabung(rS.spx, ypT)}$</div>`;
  const arti = statis ? String.raw`Gaya konstan hanya menggeser posisi seimbang menjadi $y=F_0/C=${angka(P)}$; $y_h$ bergerak di sekitarnya.`
    : B > 0 ? String.raw`Karena $B>0$, $y_h$ meluruh (disebut transien) dan lama-lama hanya $y_p$ yang tersisa (keadaan tunak) dengan amplitudo $R=\frac{F_0}{\sqrt{\Delta}}=${angka(F / Math.sqrt(Delta))}$.`
    : resonansi ? String.raw`Karena $B=0$ dan $\omega=\omega_0$ terjadi resonansi: amplitudo $y_p$ membesar linear mengikuti $x$ tanpa batas.`
    : String.raw`Karena $B=0$, tidak ada redaman yang meluruhkan $y_h$, sehingga gerak bebas dan gerak paksa bergabung dan membentuk layangan (amplitudo naik turun).`;
  h += `<div class="st"><b>Arti hasilnya.</b> ${arti}</div>`;
  return h + penjelasanFisisTakHomogen(T);
}


/* === 6. MESIN GRAFIK ================================================ */
/* Grafik(canvas, opsi) membuat grafik interaktif ala Desmos.
   Opsi: x0,x1,y0,y1 (jendela awal), auto (sumbu y menyesuaikan otomatis), cap (batas |y| saat auto),
         ff (mulai menghitung rentang y dari x ini), lx, ly (nama sumbu).
   Isi yang bisa diatur dari luar:
     g.curves = [{ f, c (warna), w (tebal), d (putus), lab (label), g (grup centang), nofit }]
     g.pts    = [{ x, y, c, t (teks keterangan) }]
     g.hd     = [{ x, y, set(x,y) }]   titik yang bisa ditarik
     g.ex0 / g.ex = fungsi gambar tambahan (di bawah / di atas kurva)
   Metode: g.draw(), g.zoom(fx,fy,cx,cy), g.reset(), g.fit() */

// Grup kurva yang bisa disembunyikan lewat kotak centang (data-g="nama" di HTML).
const TAMPIL = { res: 1, f12: 1, tgt: 1, wf: 1, comp: 1, yh: 1, yp: 1, gx: 1 };

// Langkah "rapi" untuk garis grid (1, 2, 5, 10, ...).
const langkahRapi = r => {
  const p = 10 ** Math.floor(Math.log10(r)), f = r / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
};

function Grafik(cv, opsi) {
  const G = Object.assign({ cv, x0: -2, x1: 10, y0: -5, y1: 5, auto: 1, cap: 50, curves: [], pts: [], hd: [], hv: null, lx: 'x', ly: 'y' }, opsi);
  const KIRI = 40, KANAN = 12, ATAS = 10, BAWAH = 24;            // margin untuk angka sumbu
  const awal = [G.x0, G.x1, G.y0, G.y1, G.auto];                  // jendela awal (untuk tombol reset)
  const jari = new Map();                                         // pointer yang sedang menyentuh (geser / cubit)
  let jarakAwal = 0, seret = -1;                                  // seret = indeks titik yang sedang ditarik

  const lebarX = () => (G.x1 - G.x0) / (G.W - KIRI - KANAN);      // satuan data per piksel
  const lebarY = () => (G.y1 - G.y0) / (G.H - ATAS - BAWAH);
  const posisi = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const keData = (px, py) => [G.x0 + (px - KIRI) * lebarX(), G.y1 - (py - ATAS) * lebarY()];

  G.zoom = (fx, fy, cx, cy) => {                                  // fx,fy > 1 = perbesar; (cx,cy) = titik pusat
    if (cx == null) { cx = (G.x0 + G.x1) / 2; cy = (G.y0 + G.y1) / 2; }
    G.x0 = cx - (cx - G.x0) / fx; G.x1 = cx + (G.x1 - cx) / fx;
    G.y0 = cy - (cy - G.y0) / fy; G.y1 = cy + (G.y1 - cy) / fy;
    G.auto = 0;
    G.draw();
  };
  G.reset = () => { [G.x0, G.x1, G.y0, G.y1, G.auto] = awal; G.draw(); };
  G.terlihat = () => G.curves.filter(c => !c.g || TAMPIL[c.g]);   // kurva yang tidak disembunyikan

  G.fit = () => {                                                 // atur sumbu y supaya semua kurva terlihat
    let lo = 0, hi = 0;
    const mulai = G.ff != null ? Math.max(G.x0, G.ff) : G.x0;
    if (mulai < G.x1) G.terlihat().forEach(c => {
      if (c.nofit) return;
      for (let i = 0; i <= 200; i++) {
        const y = c.f(mulai + (G.x1 - mulai) * i / 200);
        if (isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
      }
    });
    G.pts.forEach(p => { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); });
    lo = Math.max(lo, -G.cap); hi = Math.min(hi, G.cap);
    if (hi - lo < 1) { hi += .5; lo -= .5; }
    const sisi = (hi - lo) * .1;
    G.y0 = lo - sisi; G.y1 = hi + sisi;
  };

  // Kotak keterangan di grafik (seperti label Desmos). Fontnya mengecil bila teks lebih lebar dari grafik.
  function kotakTeks(g, teks, x, y, warna, garisDari) {
    let ukuran = 12, w;
    do { g.font = `${ukuran}px Inter,system-ui,sans-serif`; w = g.measureText(teks).width + 14; ukuran--; }
    while (w > G.W - KIRI - KANAN - 4 && ukuran >= 8);
    const h = 22;
    const bx = Math.min(Math.max(x, KIRI + 2), G.W - KANAN - w - 2), by = Math.min(Math.max(y - h, ATAS + 2), G.H - BAWAH - h - 2);
    if (garisDari) { g.strokeStyle = warna; g.lineWidth = 1; g.beginPath(); g.moveTo(garisDari[0], garisDari[1]); g.lineTo(bx + w / 2, by + h / 2); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.94)'; g.strokeStyle = warna; g.lineWidth = 1.5;
    g.beginPath(); (g.roundRect || g.rect).call(g, bx, by, w, h, 6); g.fill(); g.stroke();
    g.fillStyle = warna; g.textAlign = 'left'; g.fillText(teks, bx + 7, by + 15);
  }

  G.draw = () => {
    const w = G.W = cv.clientWidth, h = G.H = cv.clientHeight;
    if (!w) return;                                               // kanvas tersembunyi (tab lain)
    const dp = devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dp)) { cv.width = Math.round(w * dp); cv.height = Math.round(h * dp); }
    const g = cv.getContext('2d');
    g.setTransform(dp, 0, 0, dp, 0, 0);
    if (G.auto) G.fit();
    g.fillStyle = '#F4F6FA'; g.fillRect(0, 0, w, h);

    const X = G.X = x => KIRI + (x - G.x0) / (G.x1 - G.x0) * (w - KIRI - KANAN);
    const Y = G.Y = y => ATAS + (G.y1 - y) / (G.y1 - G.y0) * (h - ATAS - BAWAH);
    const sx = langkahRapi((G.x1 - G.x0) / 8), sy = langkahRapi((G.y1 - G.y0) / 6);

    // grid + angka sumbu
    g.font = '11px Inter,system-ui,sans-serif'; g.lineWidth = 1; g.fillStyle = '#666'; g.strokeStyle = '#dde2ec'; g.textAlign = 'center';
    for (let v = Math.ceil(G.x0 / sx) * sx; v <= G.x1; v += sx) { g.beginPath(); g.moveTo(X(v), ATAS); g.lineTo(X(v), h - BAWAH); g.stroke(); g.fillText(String(+v.toFixed(4)), X(v), h - BAWAH + 15); }
    g.textAlign = 'right';
    for (let v = Math.ceil(G.y0 / sy) * sy; v <= G.y1; v += sy) { g.beginPath(); g.moveTo(KIRI, Y(v)); g.lineTo(w - KANAN, Y(v)); g.stroke(); g.fillText(String(+v.toFixed(4)), KIRI - 5, Y(v) + 4); }
    // sumbu utama + nama sumbu
    g.strokeStyle = '#222'; g.lineWidth = 1.6; g.beginPath();
    g.moveTo(X(0), ATAS); g.lineTo(X(0), h - BAWAH); g.moveTo(KIRI, Y(0)); g.lineTo(w - KANAN, Y(0)); g.stroke();
    g.fillStyle = '#222'; g.font = 'italic 13px Inter,system-ui,sans-serif';
    g.textAlign = 'right'; g.fillText(G.lx, w - KANAN - 4, Math.min(Math.max(Y(0) - 7, ATAS + 14), h - BAWAH - 6));
    g.textAlign = 'left'; g.fillText(G.ly, Math.min(Math.max(X(0) + 7, KIRI + 4), w - KANAN - 40), ATAS + 14);

    // isi grafik (dipotong di dalam bingkai)
    g.save(); g.beginPath(); g.rect(KIRI, ATAS, w - KIRI - KANAN, h - ATAS - BAWAH); g.clip(); g.lineJoin = 'round';
    if (G.ex0) G.ex0(g, X, Y);
    const tampak = G.terlihat();
    tampak.forEach(c => {                                         // kurva
      g.strokeStyle = c.c; g.lineWidth = c.w || 2.5; g.setLineDash(c.d ? [7, 5] : []); g.beginPath();
      let turun = 0;
      for (let i = 0; i <= 400; i++) {
        const x = G.x0 + (G.x1 - G.x0) * i / 400, y = c.f(x);
        if (!isFinite(y)) { turun = 0; continue; }
        const py = Math.max(-1e4, Math.min(1e4, Y(y)));
        turun ? g.lineTo(X(x), py) : g.moveTo(X(x), py);
        turun = 1;
      }
      g.stroke();
    });
    g.setLineDash([]);
    tampak.forEach((c, i) => {                                    // label kurva (posisi bergantian agar tidak bertumpuk)
      if (!c.lab) return;
      const x = G.x0 + (G.x1 - G.x0) * [.8, .6, .4, .7, .3, .5][i % 6], y = c.f(x);
      if (isFinite(y) && y > G.y0 && y < G.y1) {
        g.fillStyle = c.c; g.beginPath(); g.arc(X(x), Y(y), 3.5, 0, 7); g.fill();
        kotakTeks(g, c.lab, X(x) + 8, Y(y) - 6, c.c);
      }
    });
    G.pts.forEach(p => {                                          // titik + keterangan
      const px = X(p.x), py = Y(p.y);
      if (px < KIRI || px > w - KANAN || py < ATAS || py > h - BAWAH) return;
      g.fillStyle = p.c; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill(); g.stroke();
      if (p.t) kotakTeks(g, p.t, px + 14, py - 12, p.c, [px, py]);
    });
    G.hd.forEach(q => {                                           // cincin pada titik yang bisa ditarik
      g.strokeStyle = WARNA.ungu; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.arc(X(q.x), Y(q.y), 11, 0, 7); g.stroke(); g.setLineDash([]);
    });
    if (G.ex) G.ex(g, X, Y);
    if (G.hv && G.curves[0] && seret < 0) {                       // pembaca nilai di bawah kursor
      const hx = keData(G.hv[0], G.hv[1])[0], hy = G.curves[0].f(hx), c = G.curves[0].c;
      g.strokeStyle = '#bbb'; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(hx), ATAS); g.lineTo(X(hx), h - BAWAH); g.stroke(); g.setLineDash([]);
      if (isFinite(hy)) { g.fillStyle = c; g.beginPath(); g.arc(X(hx), Y(hy), 4.5, 0, 7); g.fill(); kotakTeks(g, `(${+hx.toFixed(2)}, ${+hy.toFixed(2)})`, X(hx) + 10, Y(hy) - 10, c); }
    }
    g.restore();
  };

  // --- interaksi: roda mouse (zoom), seret (geser / tarik titik), dua jari (cubit) ---
  const dekatTitik = q => G.hd.findIndex(t => Math.hypot(G.X(t.x) - q[0], G.Y(t.y) - q[1]) < 14);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const q = posisi(e), c = keData(q[0], q[1]), f = Math.exp(-(e.deltaY || e.deltaX) * .0015);
    G.zoom(e.altKey ? 1 : f, e.shiftKey ? 1 : f, c[0], c[1]);     // Shift = zoom X saja, Alt = zoom Y saja
  }, { passive: false });
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId);
    const q = posisi(e); jari.set(e.pointerId, q); jarakAwal = 0;
    seret = jari.size === 1 ? dekatTitik(q) : -1;
    if (seret >= 0) G.auto = 0;
  };
  cv.onpointermove = e => {
    const q = posisi(e); G.hv = q;
    if (jari.has(e.pointerId)) {
      const lama = jari.get(e.pointerId); jari.set(e.pointerId, q);
      if (seret >= 0) { const c = keData(q[0], q[1]); G.hd[seret].set(c[0], c[1]); }
      else if (jari.size === 1) {                                  // geser
        const dx = (q[0] - lama[0]) * lebarX(), dy = (q[1] - lama[1]) * lebarY();
        G.x0 -= dx; G.x1 -= dx; G.y0 += dy; G.y1 += dy; G.auto = 0;
      } else if (jari.size === 2) {                                // cubit
        const [a, b] = [...jari.values()], jarak = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (jarakAwal) {
          const c = keData((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), f = jarak / jarakAwal;
          const { x0, x1, y0, y1 } = G;
          G.x0 = c[0] - (c[0] - x0) / f; G.x1 = c[0] + (x1 - c[0]) / f;
          G.y0 = c[1] - (c[1] - y0) / f; G.y1 = c[1] + (y1 - c[1]) / f;
        }
        jarakAwal = jarak; G.auto = 0;
      }
    } else cv.style.cursor = dekatTitik(q) >= 0 ? 'grab' : 'crosshair';
    G.draw();
  };
  cv.onpointerup = cv.onpointercancel = e => { jari.delete(e.pointerId); jarakAwal = 0; seret = -1; };
  cv.onpointerleave = () => { G.hv = null; G.draw(); };
  cv.ondblclick = G.reset;

  // tombol + / − / reset di pojok kanan atas grafik
  const bungkus = document.createElement('div'), alat = document.createElement('div');
  bungkus.className = 'gw'; alat.className = 'tb';
  alat.innerHTML = '<button title="Perbesar">+</button><button title="Perkecil">\u2212</button><button title="Kembali ke tampilan awal">\u2302</button>';
  cv.parentNode.insertBefore(bungkus, cv); bungkus.appendChild(cv); bungkus.appendChild(alat);
  const [bPlus, bMinus, bReset] = alat.children;
  bPlus.onclick = () => G.zoom(1.4, 1.4); bMinus.onclick = () => G.zoom(1 / 1.4, 1 / 1.4); bReset.onclick = G.reset;
  return G;
}

// Kotak centang tambahan di bawah grafik. daftar = [[grup, warna, teks], ...]; grup cocok dengan properti g pada kurva.
function tambahCentang(idKanvas, daftar) {
  const d = document.createElement('div');
  d.className = 'xl tg';
  d.innerHTML = daftar.map(([g, c, t]) => `<label><input type="checkbox" data-g="${g}" checked><i style="--c:${c}"></i><span>${t}</span></label>`).join('');
  $(idKanvas).parentNode.after(d);
}
// Satu pendengar untuk semua kotak centang data-g: ubah TAMPIL lalu gambar ulang tab yang aktif.
document.addEventListener('change', e => {
  const g = e.target.dataset && e.target.dataset.g;
  if (g) { TAMPIL[g] = e.target.checked; matUpd(); if (tabAktif === 2) kUpd(); nUpd(); }
});


/* === 7. TAB 1: LAB ================================================== */

const S = { A: 1, B: 5, C: 6, y0: 2, v0: -3 };                    // parameter Lab (selalu dalam rentang BATAS)
const PARAM_LAB = [['A', 'A', .1, 20], ['B', 'B', -20, 20], ['C', 'C', -20, 20], ['y0', 'y(0)', -20, 20], ['v0', 'y′(0)', -20, 20]];
let M;                                                            // model aktif Lab (hasil hitungModel(S))
let tabAktif = 0, putar = 0, fase = 0;                            // fase = posisi partikel animasi (0..1)
const grafikLab = Grafik($('cv'), { ff: 0 });

$('sl').innerHTML = PARAM_LAB.map(([k, l, lo, hi]) =>
  `<div class="row"><b class="mono">${l}</b><input type="number" step="any" id="n${k}"><input type="range" id="s${k}" min="${lo}" max="${hi}" step=".1"></div>`).join('');

// Periksa nilai baru; kembalikan pesan ramah bila di luar rentang, atau '' bila aman.
function cekBatas(k, v) {
  if (!isFinite(v)) return 'Isi dengan angka.';
  if (k === 'A') {
    if (Math.abs(v) < BATAS.A[0]) return 'A terlalu dekat ke 0 (A = 0 bukan ordo 2 lagi). Pakai 0,001 ≤ |A| ≤ 10.000 agar hasilnya bisa ditampilkan dengan akurat.';
    if (Math.abs(v) > BATAS.A[1]) return 'A terlalu besar. Pakai 0,001 ≤ |A| ≤ 10.000 agar hasilnya bisa ditampilkan dengan akurat.';
  } else if (Math.abs(v) > BATAS.lain) {
    return `Nilai terlalu besar. Pakai |${k === 'v0' ? 'y′(0)' : k === 'y0' ? 'y(0)' : k}| ≤ 10.000 agar hasilnya bisa ditampilkan dengan akurat.`;
  }
  return '';
}
// Satu pintu untuk mengubah parameter Lab (dari kotak angka, slider, tombol ACAK, atau titik yang ditarik).
function ubahParam(k, v, sumber) {
  const pesan = cekBatas(k, v);
  if (pesan) { $('warn').textContent = pesan; if (sumber !== 'ketik') upd(); return; }   // tolak; kembalikan tampilan ke nilai sah
  $('warn').textContent = '';
  S[k] = v;
  upd(sumber === 'ketik' ? k : undefined);
}
PARAM_LAB.forEach(([k]) => {
  $('n' + k).oninput = e => { const v = parseFloat(e.target.value); ubahParam(k, v, 'ketik'); };
  $('s' + k).oninput = e => ubahParam(k, +e.target.value, 'slider');
});
['o_tg', 'o_d1', 'o_d2', 'o_bs'].forEach(id => $(id).onchange = () => { aturKurvaLab(); grafikLab.draw(); });
$('rnd').onclick = () => {
  Object.assign(S, { A: acak(1, 3), B: acak(-8, 8), C: acak(-8, 8), y0: acak(-5, 5), v0: acak(-8, 8) });
  $('warn').textContent = '';
  upd();
};
$('zi').onclick = () => grafikLab.zoom(1.4, 1.4);
$('zo').onclick = () => grafikLab.zoom(1 / 1.4, 1 / 1.4);
$('zf').onclick = grafikLab.reset;
$('pp').onclick = () => { putar = !putar; $('pp').textContent = putar ? '❚❚ PAUSE' : '▶ PLAY'; };

// Susun kurva, titik, dan titik-tarik di grafik Lab sesuai model M dan kotak centang.
function aturKurvaLab() {
  const { f, f1, f2, c1, c2, k } = M, singgung = $('o_tg').checked;
  grafikLab.curves = [
    { f, c: WARNA.kasus[k], w: 3, lab: `y(x): solusi (kasus ${k})` },
    ...(singgung ? [{ f: x => S.y0 + S.v0 * x, c: WARNA.ungu, d: 1, w: 1.8, nofit: 1, lab: `garis singgung, kemiringan ${angka(S.v0)}` }] : []),
    ...($('o_d1').checked ? [{ f: M.fp, c: WARNA.biru, d: 1, lab: 'y′(x): kecepatan' }] : []),
    ...($('o_d2').checked ? [{ f: M.fpp, c: WARNA.merah, d: 1, lab: 'y″(x): percepatan' }] : []),
    ...($('o_bs').checked ? [{ f: x => c1 * f1(x), c: WARNA.abu, w: 1.8, lab: 'c₁f₁' }, { f: x => c2 * f2(x), c: WARNA.abu, w: 1.8, lab: 'c₂f₂' }] : [])
  ];
  grafikLab.pts = [
    { x: 0, y: S.y0, c: WARNA.ungu, t: `Titik awal (0, ${angka(S.y0)}): tarik untuk mengubah y(0)` },
    ...(singgung ? [{ x: 1, y: S.y0 + S.v0, c: WARNA.ungu, t: `Tarik untuk mengubah y′(0) = ${angka(S.v0)}` }] : [])
  ];
  grafikLab.hd = [
    { x: 0, y: S.y0, set: (x, y) => ubahParam('y0', Math.round(y * 10) / 10, 'tarik') },
    ...(singgung ? [{ x: 1, y: S.y0 + S.v0, set: (x, y) => ubahParam('v0', Math.round((y - S.y0) * 10) / 10, 'tarik') }] : [])
  ];
  grafikLab.cap = Math.max(10, 3 * (Math.abs(S.y0) + Math.abs(S.v0)));
}
grafikLab.ex = (g, X, Y) => {                                     // partikel animasi di sepanjang kurva
  if (putar || fase > 0) {
    const x = grafikLab.x0 + (grafikLab.x1 - grafikLab.x0) * fase;
    g.fillStyle = WARNA.hitam; g.beginPath(); g.arc(X(x), Y(M.f(x)), 6, 0, 7); g.fill();
  }
};

// Perbarui seluruh Lab. sumber = id parameter yang sedang diketik (kotaknya tidak ditimpa).
function upd(sumber) {
  PARAM_LAB.forEach(([k]) => { if (k !== sumber) $('n' + k).value = S[k]; $('s' + k).value = S[k]; });
  $('eq').innerHTML = persamaan(S.A, S.B, S.C);
  M = hitungModel(S);
  $('term').innerHTML = langkah(M, true);
  aturKurvaLab();
  grafikLab.draw();
  matUpd();
}


/* === 8. TAB 2: MATERI =============================================== */

let rMateri = -2, c1Materi = 1, c2Materi = 1, bergantung = 0, indeksAkar = 0;
const grafikTebak = Grafik($('c1a'), { x0: -8, x1: 8, lx: 'r', ly: 'p(r)' });      // p(r) = Ar² + Br + C
const grafikResidu = Grafik($('c1b'), { x0: -2, x1: 6, cap: 30 });                  // e^{rx} dan ruas kiri persamaan
const grafikKombinasi = Grafik($('c2'), { x0: -2, x1: 8, cap: 30 });                // c1 f1 + c2 f2
const grafikWronskian = Grafik($('c3'), { x0: -2, x1: 6, cap: 30 });                // W(x)
const pKarakteristik = r => S.A * r * r + S.B * r + S.C;
const akarReal = () => M.k === 1 ? [M.a, M.b] : M.k === 2 ? [M.a] : [];

$('rr').oninput = e => { rMateri = +e.target.value; matUpd(); };
$('cc1').oninput = e => { c1Materi = +e.target.value; matUpd(); };
$('cc2').oninput = e => { c2Materi = +e.target.value; matUpd(); };
$('jr').onclick = () => { const a = akarReal(); if (a.length) { rMateri = a[indeksAkar++ % a.length]; $('rr').value = rMateri; matUpd(); } };
$('sn').onclick = () => { c1Materi = M.c1; c2Materi = M.c2; $('cc1').value = c1Materi; $('cc2').value = c2Materi; matUpd(); };
$('dp').onclick = () => { bergantung = !bergantung; $('dp').textContent = bergantung ? 'KEMBALIKAN f₂ ASLI' : 'JADIKAN f₂ = 2·f₁'; matUpd(); };

function matUpd() {
  if (!M || tabAktif !== 1) return;
  const { k, f1, f2, f } = M, warna = WARNA.kasus[k], pr = pKarakteristik(rMateri);
  const toleransi = .015 * (Math.abs(S.A) + Math.abs(S.B) + Math.abs(S.C)), akarKena = Math.abs(pr) < toleransi;
  $('rv').textContent = angka(rMateri); $('v1').textContent = angka(c1Materi); $('v2').textContent = angka(c2Materi);

  // 1. menebak e^{rx}
  grafikTebak.curves = [{ f: pKarakteristik, c: warna, w: 3, lab: 'p(r) = Ar² + Br + C' }];
  grafikTebak.pts = [...akarReal().map(x => ({ x, y: 0, c: WARNA.hitam, t: `akar r = ${angka(x)}` })),
                     { x: rMateri, y: pr, c: WARNA.ungu, t: `r = ${angka(rMateri)}, p(r) = ${angka(pr)}` }];
  grafikTebak.ex = g => { if (k === 3) { g.fillStyle = WARNA.oranye; g.textAlign = 'left'; g.fillText('D < 0: tidak ada akar real', 50, 22); } };
  grafikResidu.curves = [
    { f: x => Math.exp(rMateri * x), c: warna, w: 3, lab: 'y = e^(rx)' },
    { f: x => pr * Math.exp(rMateri * x), c: WARNA.oranye, w: 2, d: 1, g: 'res', lab: 'Ay″+By′+Cy = p(r)·e^(rx)' }
  ];
  $('t1').innerHTML = `<div class="st">Nilai sekarang: $r=${angka(rMateri)}$, sehingga $p(r)=${angka(pr)}$.</div>`
    + `<div class="st">Ruas kiri persamaan $=p(r)\\,e^{rx}=${angka(pr)}\\,e^{${kaliX(rMateri)}}$.</div>`
    + `<div class="st" style="color:${akarKena ? WARNA.hijau : WARNA.oranye}"><b>${akarKena ? 'Nilainya nol, jadi $r$ adalah akar dan $y=e^{rx}$ ADALAH solusi.' : 'Tidak nol, jadi $y=e^{rx}$ BUKAN solusi.'}</b></div>`
    + (k === 3 ? '<div class="st">Karena $D\\lt0$, tidak ada $r$ real yang membuat $p(r)=0$. Akarnya kompleks, itu sebabnya solusinya bergelombang.</div>' : '');

  // 2. kombinasi linear
  const g1 = x => c1Materi * f1(x) + c2Materi * f2(x);
  const y0Now = g1(0), v0Now = c1Materi * M.p1(0) + c2Materi * M.p2(0);
  const cocokY = Math.abs(y0Now - S.y0) < .05, cocokV = Math.abs(v0Now - S.v0) < .05;
  grafikKombinasi.curves = [
    { f: f1, c: WARNA.hijau, w: 1.8, g: 'f12', lab: 'f₁' },
    { f: f2, c: WARNA.oranye, w: 1.8, g: 'f12', lab: 'f₂' },
    { f, c: WARNA.kuning, w: 2, d: 1, g: 'tgt', lab: 'solusi MNA (target)' },
    { f: g1, c: WARNA.hitam, w: 3, lab: 'c₁f₁ + c₂f₂' }
  ];
  grafikKombinasi.pts = [{ x: 0, y: S.y0, c: WARNA.ungu, t: 'titik awal (0, y(0))' }];
  $('t2').innerHTML = `<div class="st">$y(0)=${angka(y0Now)}$ (target $${angka(S.y0)}$) ${cocokY ? '✓ cocok' : '✗ belum'}</div>`
    + `<div class="st">$y'(0)=${angka(v0Now)}$ (target $${angka(S.v0)}$) ${cocokV ? '✓ cocok' : '✗ belum'}</div>`
    + (cocokY && cocokV ? `<div class="st" style="color:${WARNA.hijau}"><b>Kedua syarat awal terpenuhi: inilah solusi MNA yang tunggal.</b></div>`
      : '<div class="st">Belum cocok. Dua syarat awal menentukan $c_1$ dan $c_2$ secara unik; tombol di bawah mengisinya otomatis.</div>');

  // 3. Wronskian (turunan eksak dari model)
  const f2w = bergantung ? x => 2 * f1(x) : f2, f2p = bergantung ? x => 2 * M.p1(x) : M.p2;
  const W = x => f1(x) * f2p(x) - f2w(x) * M.p1(x);
  grafikWronskian.curves = [
    { f: f1, c: WARNA.hijau, w: 1.8, g: 'wf', lab: 'f₁' },
    { f: f2w, c: WARNA.oranye, w: 1.8, g: 'wf', lab: bergantung ? 'f₂ = 2f₁' : 'f₂' },
    { f: W, c: WARNA.kuning, w: 3, lab: 'W(x) = f₁f₂′ − f₂f₁′' }
  ];
  $('t3').innerHTML = `<div class="st">Rumus untuk pasangan solusi ini: ${rumus(M).W}</div>`
    + `<div class="st" style="color:${bergantung ? WARNA.oranye : WARNA.hijau}"><b>${bergantung ? '$W\\equiv0$: $f_1,f_2$ bergantung linear (satu hanya kelipatan yang lain), jadi bukan himpunan fundamental.' : '$W\\neq0$: $f_1,f_2$ bebas linear, jadi layak membentuk solusi umum $c_1f_1+c_2f_2$.'}</b></div>`;
  [grafikTebak, grafikResidu, grafikKombinasi, grafikWronskian].forEach(g => g.draw());
}


/* === 9. TAB 3: BEDAH 3 KASUS ======================================== */

// Persamaan dibuat dari akar: akar real p,q (B = −(p+q), C = pq) atau akar kompleks al ± be i (B = −2al, C = al²+be²). A = 1.
const K = { mode: 'r', p: -1, q: -4, al: -.5, be: 3 };
let KM, waktuK = 0, jedaK = 0;                                    // model kasus, waktu animasi, status jeda
const grafikPeta = Grafik($('k1'), { x0: -9, x1: 5, y0: -8, y1: 8, auto: 0, lx: 'Re', ly: 'Im' });
const grafikKasus = Grafik($('k2'), { x0: -1, x1: 10, cap: 20, ff: 0 });

function bangunSliderAkar() {
  const daftar = K.mode === 'r' ? [['p', 'r₁', -8, 8], ['q', 'r₂', -8, 8]] : [['al', 'α (bagian real)', -4, 3], ['be', 'β (bagian imajiner)', 0, 8]];
  $('ks').innerHTML = daftar.map(([k, l, lo, hi]) =>
    `<div class="row"><b class="mono">${l}</b><b class="mono" id="kv${k}"></b><input type="range" id="ks_${k}" min="${lo}" max="${hi}" step=".1" value="${K[k]}"></div>`).join('');
  daftar.forEach(([k]) => $('ks_' + k).oninput = e => { K[k] = +e.target.value; kUpd(); });
}
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
  K.mode = b.dataset.m;
  document.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b));
  bangunSliderAkar(); kUpd();
});
$('eqr').onclick = () => { if (K.mode === 'r') K.q = K.p; else K.be = 0; bangunSliderAkar(); kUpd(); };
$('kp').onclick = () => { jedaK = !jedaK; $('kp').textContent = jedaK ? '▶ LANJUT' : '❚❚ PAUSE'; };

function kUpd() {
  const real = K.mode === 'r';
  const B = real ? -(K.p + K.q) : -2 * K.al, C = real ? K.p * K.q : K.al * K.al + K.be * K.be;
  KM = hitungModel({ A: 1, B, C, y0: 1, v0: 0 });
  const { k, a, b, c1, c2, f1, f2, f, D } = KM, R_ = rumus(KM), warna = WARNA.kasus[k];
  ['p', 'q', 'al', 'be'].forEach(n => { const el = $('kv' + n); if (el) el.textContent = angka(K[n]); });
  let ym = .01; for (let i = 0; i <= 200; i++) ym = Math.max(ym, Math.abs(f(i * .05)));
  KM.ym = ym;                                                     // simpangan terbesar (untuk skala animasi pegas)
  const selubung = Math.hypot(c1, c2);

  grafikKasus.curves = k === 3
    ? [{ f, c: warna, w: 3, lab: 'y(x)' },
       { f: x => selubung * Math.exp(a * x), c: WARNA.abu, w: 1.8, d: 1, g: 'comp', lab: 'selubung R·e^(αx)' },
       { f: x => -selubung * Math.exp(a * x), c: WARNA.abu, w: 1.8, d: 1, g: 'comp' }]
    : [{ f, c: warna, w: 3, lab: 'y(x)' },
       { f: x => c1 * f1(x), c: WARNA.abu, w: 1.8, g: 'comp', lab: 'c₁f₁' },
       { f: x => c2 * f2(x), c: WARNA.abu, w: 1.8, g: 'comp', lab: 'c₂f₂' }];
  grafikPeta.pts = (k === 3 ? [[a, b, `r = ${angka(a)} + ${angka(b)}i`], [a, -b, `r = ${angka(a)} − ${angka(b)}i`]]
    : k === 2 ? [[a, 0, `akar kembar r = ${angka(a)}`]] : [[a, 0, `r₁ = ${angka(a)}`], [b, 0, `r₂ = ${angka(b)}`]])
    .map(([x, y, t]) => ({ x, y, t, c: warna }));

  const info = ['',
    String.raw`<b>Redaman berlebih (overdamped).</b> Dua akar real berbeda, jadi solusinya jumlah dua eksponensial. Fisisnya seperti balok di dalam madu: gesekan begitu kuat sehingga balok merayap pelan kembali ke posisi seimbang tanpa berayun sedikit pun.`,
    String.raw`<b>Redaman kritis (critically damped).</b> Akar kembar $r=-\frac{B}{2A}$ hanya memberi satu solusi $e^{rx}$. Reduksi orde d'Alembert, $y=v(x)e^{rx}$, menghasilkan $e^{rx}\big[Av''+(2Ar+B)v'+(Ar^2+Br+C)v\big]=0$. Karena $2Ar+B=0$ dan $Ar^2+Br+C=0$, tersisa $Av''=0$, jadi $v=c_1+c_2x$: itulah asal pengali $x$. Fisisnya, ini peredaman paling pas: balok kembali ke posisi seimbang paling cepat tanpa berayun, seperti peredam kejut mobil yang dirancang ideal.`,
    String.raw`<b>Redaman kurang (underdamped).</b> Akar kompleks $r=\alpha\pm\beta i$. Bagian real $\alpha=${angka(a)}$ mengatur seberapa cepat gelombang mengecil (selubung $e^{\alpha x}$), bagian imajiner $\beta=${angka(b)}$ mengatur kecepatan berayun, dengan periode $2\pi/\beta=${angka(2 * Math.PI / b)}$. Fisisnya, balok berayun bolak-balik sambil mengecil seperti bandul atau senar gitar; makin besar $\beta$ makin cepat ayunannya, makin negatif $\alpha$ makin cepat berhenti.`][k];
  const positif = Math.max(a, k === 1 ? b : a) > 0;
  $('kt').innerHTML = `<div class="st">${persamaan(1, B, C)} dengan $D=${angka(D)}$ ${lencanaKasus(k)}</div>`
    + `<div class="st">Akar: ${R_.rt}</div><div class="st">${info}</div>`
    + `<div class="st" style="color:${warna}"><b>Solusi:</b> ${R_.sp}</div>`
    + (positif ? String.raw`<div class="st" style="color:${WARNA.oranye}"><b>Catatan fisika.</b> Ada akar dengan $\mathrm{Re}(r)\gt0$, artinya $B\lt0$ (redaman negatif: sistem mendapat energi dari luar) atau $C\lt0$ (gaya tolak, seperti bandul terbalik). Pegas pasif biasa memiliki $B\ge0$ dan $C\gt0$, sehingga akarnya selalu $\mathrm{Re}(r)\le0$ dan geraknya tidak pernah membesar sendiri.</div>` : '');
  grafikPeta.draw(); grafikKasus.draw(); gambarPegas();
}
grafikPeta.ex0 = (g, X) => {                                       // area hijau muda = Re < 0 (solusi meluruh)
  g.fillStyle = 'rgba(56,183,100,.12)'; g.fillRect(0, 0, X(0), grafikPeta.H);
  g.fillStyle = WARNA.hijau; g.font = '12px Inter,sans-serif'; g.textAlign = 'left'; g.fillText('Re < 0: solusi meluruh menuju 0', 48, 24);
};
grafikKasus.ex = (g, X, Y) => {                                    // titik waktu yang bergerak, sinkron dengan balok
  g.fillStyle = WARNA.hitam; g.beginPath(); g.arc(X(waktuK), Y(KM.f(waktuK)), 6, 0, 7); g.fill();
};
function gambarPegas() {                                           // dinding + pegas + balok, posisi balok = y(waktu)
  const cv = $('k3'), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !KM) return;
  const dp = devicePixelRatio || 1;
  if (cv.width !== Math.round(w * dp)) { cv.width = Math.round(w * dp); cv.height = Math.round(h * dp); }
  const g = cv.getContext('2d');
  g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h);
  const seimbang = w * .6, bx = seimbang + KM.f(waktuK) / KM.ym * w * .28, cy = h / 2;
  g.fillStyle = '#5A6988'; g.fillRect(0, 8, 12, h - 16);                              // dinding
  g.strokeStyle = WARNA.abu; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(seimbang, 8); g.lineTo(seimbang, h - 8); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#555'; g.font = '12px Inter,sans-serif'; g.textAlign = 'left';
  g.fillText('posisi seimbang (y = 0)', seimbang + 6, h - 10); g.fillText(`balok: y = ${angka(KM.f(waktuK))}`, 16, h - 10);
  g.strokeStyle = '#444'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, cy);           // pegas zig-zag
  const ujung = bx - 22, ruas = 16;
  for (let i = 1; i <= ruas; i++) g.lineTo(12 + (ujung - 12) * i / ruas, cy + (i % 2 ? -12 : 12) * (i < ruas ? 1 : 0));
  g.stroke();
  g.fillStyle = WARNA.kasus[KM.k]; g.strokeStyle = '#0F101A'; g.fillRect(bx - 22, cy - 22, 44, 44); g.strokeRect(bx - 22, cy - 22, 44, 44);   // balok
}


/* === 10. TAB 4: TAK HOMOGEN & RESONANSI ============================= */

// Parameter dibatasi pada rentang fisis: massa > 0, redaman >= 0, kekakuan > 0.
const N = { A: 1, B: 0, C: 4, F: 1, w: 1.5, y0: 0, v0: 0 };
const PARAM_N = [['A', 'A (massa)', .5, 5, .1], ['B', 'B (redaman)', 0, 6, .1], ['C', 'C (kekakuan)', .5, 30, .5],
                 ['F', 'F₀ (dorongan maks.)', 0, 5, .1], ['w', 'ω (frekuensi gaya)', 0, 10, .05], ['y0', 'y(0)', -5, 5, .1], ['v0', 'y′(0)', -5, 5, .1]];
let NM;                                                            // model aktif tab ini (hasil hitungTakHomogen)
const grafikN1 = Grafik($('n1'), { x0: -1, x1: 30, cap: 200, ff: 0 });
const grafikN2 = Grafik($('n2'), { x0: 0, x1: 12, cap: 20, lx: 'ω', ly: 'R' });

$('nsl').innerHTML = PARAM_N.map(([k, l, lo, hi, st]) =>
  `<div class="row"><b class="mono">${l}</b><b class="mono" id="nv${k}"></b><input type="range" id="ns${k}" min="${lo}" max="${hi}" step="${st}" value="${N[k]}"></div>`).join('');
PARAM_N.forEach(([k]) => $('ns' + k).oninput = e => { N[k] = +e.target.value; nUpd(); });
$('nw0').onclick = () => { N.w = Math.sqrt(N.C / N.A); nUpd(); };     // set ω = ω₀ persis (slider tidak ikut digeser)
$('nb0').onclick = () => { N.B = 0; $('nsB').value = 0; nUpd(); };

function nUpd() {
  if (tabAktif !== 3) return;
  NM = hitungTakHomogen(N);
  const { A, B, C, F, w, resonansi, statis, R, w0 } = NM;
  PARAM_N.forEach(([k]) => { $('nv' + k).textContent = angka(N[k]); });
  $('neq').innerHTML = String.raw`$${koefDepan(A)}y''${sukuTanda(B, "y'")}${sukuTanda(C, 'y')}=${statis ? angka(F) : jumlahSuku([[F, String.raw`\cos ` + kaliX(w)]])}$`;

  const amplitudoR = u => F / Math.sqrt((C - A * u * u) ** 2 + (B * u) ** 2);
  grafikN1.curves = [
    { f: NM.f, c: WARNA.hijau, w: 3, lab: 'y(x) = yh + yp (total)' },
    { f: NM.yp, c: WARNA.oranye, w: 2, d: 1, g: 'yp', lab: resonansi ? 'yp: amplitudo membesar (resonansi)' : 'yp: respons paksa (tunak)' },
    { f: NM.hm.f, c: WARNA.abu, w: 2, d: 1, g: 'yh', lab: 'yh: gerak bebas (transien)' },
    { f: NM.g, c: WARNA.ungu, w: 1.5, d: 1, g: 'gx', lab: 'gaya luar g(x)' }
  ];
  grafikN1.pts = [{ x: 0, y: N.y0, c: WARNA.ungu, t: 'titik awal (0, y(0))' }];
  grafikN2.curves = [{ f: amplitudoR, c: WARNA.hijau, w: 3, lab: 'amplitudo R(ω)' }];
  grafikN2.pts = [{ x: w, y: Math.min(amplitudoR(w), 20), c: WARNA.ungu, t: `ω = ${angka(w)}, R = ${isFinite(amplitudoR(w)) ? angka(amplitudoR(w)) : 'tak hingga'}` }];
  grafikN2.ex0 = (g, X) => {                                        // garis putus di ω₀
    g.strokeStyle = WARNA.ungu; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(w0), 0); g.lineTo(X(w0), grafikN2.H); g.stroke(); g.setLineDash([]);
    g.fillStyle = WARNA.ungu; g.font = '12px Inter,sans-serif'; g.textAlign = 'left'; g.fillText(`ω₀ = ${angka(w0)} (frekuensi alami)`, X(w0) + 6, 22);
  };
  const rasio = w / w0;
  $('ni').innerHTML = `<div class="st">$\\omega_0=\\sqrt{C/A}=${angka(w0)}$ dan rasio $\\omega/\\omega_0=${angka(rasio)}$.</div>`
    + (resonansi ? `<div class="st" style="color:${WARNA.oranye}"><b>RESONANSI.</b> $B=0$ dan $\\omega=\\omega_0$: gaya luar tepat searah dengan getaran alami, sehingga amplitudo $y_p$ membesar linear tanpa batas.</div>`
      : Math.abs(rasio - 1) < .12 && B < .3 ? `<div class="st" style="color:${WARNA.kuning}"><b>Mendekati resonansi.</b> Amplitudo respons paksa sangat besar ($R=${angka(R)}$) dan terlihat efek layangan (amplitudo naik turun).</div>`
      : `<div class="st">Amplitudo respons paksa $R=\\frac{F_0}{\\sqrt{\\Delta}}=${angka(R)}$.</div>`);
  $('nt').innerHTML = langkahTakHomogen(NM);
  grafikN1.draw(); grafikN2.draw();
}


/* === 11. TAB 5: BANK SOAL =========================================== */
/* Soal dibangkitkan algoritma: akar dipilih rapi, koefisien dihitung dari akar, jadi kunci jawaban selalu benar.
   Riwayat soal (kunci A,B,C,y0,v0) disimpan di localStorage agar soal tidak kembar, bahkan setelah halaman dibuka ulang. */

let soalAktif = null, skor = [0, 0], pilihan = null, riwayat = [], nomorSoal = 0;
try { riwayat = JSON.parse(localStorage.getItem('pdlh_riwayat') || '[]'); } catch (e) { /* localStorage tidak tersedia */ }
const kunciSoal = o => [o.A, o.B, o.C, o.y0, o.v0].join(',');
const sudahAda = o => riwayat.includes(kunciSoal(o));
const catatSoal = o => {
  riwayat = [...riwayat, kunciSoal(o)].slice(-300);
  try { localStorage.setItem('pdlh_riwayat', JSON.stringify(riwayat)); } catch (e) { /* abaikan */ }
};
const kocok = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

// Bangkitkan koefisien untuk kasus k, bila adaSyaratAwal ada y(0), y'(0). tingkat: 1 mudah, 2 sedang, 3 sulit.
function bangkitkanSoal(k, adaSyaratAwal, tingkat) {
  const A = tingkat === 1 ? 1 : tingkat === 2 ? [1, 1, 2][acak(0, 2)] : [2, 3, 4, -1][acak(0, 3)];
  const r = tingkat === 1 ? 4 : tingkat === 2 ? 6 : 9;
  let B, C;
  if (k === 1) {                                   // dua akar bulat p, q (berbeda)
    const p = acak(-r, r); let q = acak(-r, r);
    if (p === q) q += acak(1, 3);
    B = -A * (p + q); C = A * p * q;
  } else if (k === 2) {                            // akar kembar p
    const p = acak(-r + 1, r - 1);
    B = -2 * A * p; C = A * p * p;
  } else {                                         // akar kompleks al ± be i
    const al = acak(-(r >> 1), r >> 1), be = acak(1, tingkat === 3 ? 6 : 4);
    B = -2 * A * al; C = A * (al * al + be * be);
  }
  return { A, B, C, y0: adaSyaratAwal ? acak(-r, r) : null, v0: adaSyaratAwal ? acak(-2 * r, 2 * r) : null };
}

function soalBaru() {
  const k = +$('sk').value || acak(1, 3), jenis = +$('sj').value;
  const adaSyaratAwal = jenis ? jenis === 2 : Math.random() < .5, tingkat = +$('st').value, tema = TEMA_SOAL[acak(0, TEMA_SOAL.length - 1)];
  let soal;
  for (let i = 0; i < 80; i++) {                                    // cari kombinasi yang belum pernah keluar
    soal = bangkitkanSoal(k, adaSyaratAwal, tingkat);
    if (adaSyaratAwal && !soal.y0 && !soal.v0) soal.y0 = 1;         // hindari soal trivial (y(0) = y'(0) = 0)
    if (!sudahAda(soal)) break;
  }
  catatSoal(soal); nomorSoal++;

  const { A, B, C } = soal, mna = soal.y0 != null && soal.v0 != null, y0 = mna ? soal.y0 : 0, v0 = mna ? soal.v0 : 0;
  const model = hitungModel({ A, B, C, y0, v0 });
  const jawaban = o => mna ? rumus(o).sp : rumus(o).gen;
  // Pengecoh: tanda akar dibalik, y0 dan v0 ditukar, atau koefisien digeser sedikit.
  const dipakai = new Set([jawaban(model)]), pengecoh = [];
  const tambah = o => { if (pengecoh.length < 3) { const t = jawaban(hitungModel(o)); if (!dipakai.has(t)) { dipakai.add(t); pengecoh.push(t); } } };
  tambah({ A, B: -B, C, y0, v0 });
  if (mna) tambah({ A, B, C, y0: v0, v0: y0 });
  for (let i = 0; i < 80 && pengecoh.length < 3; i++) tambah({ A, B: B + acak(-3, 3), C: C + acak(-3, 3), y0: y0 + acak(-2, 2), v0: v0 + acak(-3, 3) });
  const opsi = kocok([jawaban(model), ...pengecoh]);

  soalAktif = {
    opsi, kunci: opsi.indexOf(jawaban(model)), sudahDicoba: 0,
    pembahasan: `<div class="st"><b>Pembahasan lengkap</b> (langkah demi langkah, sama seperti solver di tab Lab)</div>` + langkah(model, mna)
  };
  pilihan = null;
  $('qb').style.display = 'block';
  $('qc').textContent = `Konteks soal: ${tema}. Persamaan di bawah memodelkan simpangan y dari posisi seimbang.`;
  $('qq').innerHTML = `Tentukan ${mna ? 'solusi khusus (MNA)' : 'solusi umum'} dari ${persamaan(A, B, C)}${mna ? ` dengan $y(0)=${angka(y0)}$ dan $y'(0)=${angka(v0)}$` : ''}.`;
  $('qo').innerHTML = opsi.map((o, j) => `<button class="opt mono" data-j="${j}">${'ABCD'[j]}. ${o}</button>`).join('');
  $('qx').innerHTML = '';
  $('qm').textContent = `Soal ke-${nomorSoal} · kasus ${k} · tingkat ${['', 'mudah', 'sedang', 'sulit'][tingkat]} · dibangkitkan algoritma (kunci dijamin benar) dan belum pernah muncul sebelumnya.`;
}
$('nq').onclick = soalBaru;
$('qo').onclick = e => {                                            // pilih jawaban
  const b = e.target.closest('button');
  if (!b) return;
  pilihan = +b.dataset.j;
  document.querySelectorAll('#qo .opt').forEach(x => x.classList.toggle('sel', x === b));
};
$('qk').onclick = () => {                                           // cek jawaban
  if (!soalAktif) return;
  if (pilihan == null) { $('qx').textContent = 'Pilih salah satu jawaban dulu.'; return; }
  document.querySelectorAll('#qo .opt').forEach((b, j) => {
    b.classList.remove('sel', 'ok', 'bad');
    if (j === soalAktif.kunci) b.classList.add('ok'); else if (j === pilihan) b.classList.add('bad');
  });
  const benar = pilihan === soalAktif.kunci;
  if (!soalAktif.sudahDicoba) { soalAktif.sudahDicoba = 1; skor[1]++; if (benar) skor[0]++; $('qsc').textContent = `Skor ${skor[0]}/${skor[1]}`; }
  $('qx').innerHTML = `<b style="color:${benar ? WARNA.hijau : WARNA.oranye}">${benar ? 'BENAR!' : 'BELUM TEPAT.'}</b>`
    + `<div class="st"><b>Kunci jawaban: ${'ABCD'[soalAktif.kunci]}.</b> ${soalAktif.opsi[soalAktif.kunci]}</div>${soalAktif.pembahasan}`;
};


/* === 12. NAVIGASI, ANIMASI, INISIALISASI ============================ */

document.querySelector('nav').onclick = e => {                      // pindah tab
  const t = e.target.dataset.t;
  if (t == null) return;
  tabAktif = +t;
  document.querySelectorAll('nav .btn').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  document.querySelectorAll('.tab').forEach((s, i) => s.classList.toggle('on', i === tabAktif));
  if (tabAktif === 0) grafikLab.draw();
  if (tabAktif === 1) matUpd();
  if (tabAktif === 2) { bangunSliderAkar(); kUpd(); }
  if (tabAktif === 3) nUpd();
};
addEventListener('resize', () => { grafikLab.draw(); matUpd(); nUpd(); if (tabAktif === 2) kUpd(); });

let waktuLalu = performance.now();
function bingkai(sekarang) {                                        // loop animasi (partikel Lab dan balok pegas)
  const dt = Math.min(.1, (sekarang - waktuLalu) / 1000);
  waktuLalu = sekarang;
  if (putar && tabAktif === 0) { fase = (fase + dt / 7) % 1; grafikLab.draw(); }
  if (tabAktif === 2 && !jedaK && KM) { waktuK = (waktuK + dt * 1.5) % 10; grafikKasus.draw(); gambarPegas(); }
  requestAnimationFrame(bingkai);
}

// Legenda di bawah setiap grafik. Setiap baris: [warna, jenis (''=garis, 'd'=putus, 'q'=titik), penjelasan].
isiLegenda('lg0', [
  [WARNA.hijau, '', String.raw`<b>Kurva tebal</b> = solusi $y(x)$. Warnanya mengikuti kasus: hijau = $D\gt0$, kuning tua = $D=0$, oranye = $D\lt0$ (dua akar real berbeda, akar kembar, akar kompleks).`],
  [WARNA.ungu, 'q', String.raw`<b>Bulatan ungu di $x=0$</b> = syarat awal $(0,\,y(0))$, tempat kurva dimulai. Tarik naik turun untuk mengubah $y(0)$.`],
  [WARNA.ungu, 'd', String.raw`<b>Garis putus ungu</b> = garis singgung di $x=0$ dengan kemiringan $y'(0)$. Bulatan ungu kedua di ujungnya bisa ditarik untuk mengubah $y'(0)$.`],
  [WARNA.biru, 'd', String.raw`<b>Biru putus</b> = $y'(x)$, kecepatan balok (muncul bila dicentang).`],
  [WARNA.merah, 'd', String.raw`<b>Merah putus</b> = $y''(x)$, percepatan (muncul bila dicentang). Bersama $y$ dan $y'$ ia memperlihatkan bahwa $Ay''+By'+Cy=0$.`],
  [WARNA.abu, '', String.raw`<b>Abu-abu</b> = dua komponen $c_1f_1$ dan $c_2f_2$ yang dijumlahkan menjadi $y(x)$ (muncul bila dicentang).`],
  [WARNA.hitam, 'q', String.raw`<b>Bulatan hitam</b> = partikel animasi (tombol PLAY). <b>Garis dan titik tipis</b> yang mengikuti kursor = pembaca nilai $x$ dan $y$.`]]);
isiLegenda('lg1', [
  [WARNA.hijau, '', String.raw`<b>Kurva berwarna</b> (warna sesuai kasus) = $p(r)=Ar^2+Br+C$. Sumbu mendatar di sini adalah $r$ (bukan $x$), sumbu tegak adalah nilai $p(r)$.`],
  [WARNA.hitam, 'q', String.raw`<b>Bulatan hitam</b> = akar, yaitu titik tempat kurva memotong sumbu mendatar ($p(r)=0$). Tidak ada bila $D\lt0$.`],
  [WARNA.ungu, 'q', String.raw`<b>Bulatan ungu</b> = nilai $r$ yang sedang dipilih. Saat ia menimpa bulatan hitam, $e^{rx}$ menjadi solusi.`]]);
isiLegenda('lg2', [
  [WARNA.hijau, '', String.raw`<b>Kurva tebal</b> = tebakan $y=e^{rx}$ untuk $r$ yang dipilih.`],
  [WARNA.oranye, 'd', String.raw`<b>Oranye putus</b> = hasil memasukkan tebakan ke ruas kiri, yaitu $Ay''+By'+Cy=p(r)e^{rx}$. Jika rata di nol, persamaan terpenuhi dan tebakannya benar.`]]);
isiLegenda('lg3', [
  [WARNA.hijau, '', String.raw`<b>Hijau</b> = $f_1(x)$ dan <b>oranye</b> = $f_2(x)$, dua pola gerak dasar dari akar-akar tadi. Keduanya bahan baku jawaban.`],
  [WARNA.hitam, '', String.raw`<b>Hitam tebal</b> = $c_1f_1+c_2f_2$, campuran buatanmu.`],
  [WARNA.kuning, 'd', String.raw`<b>Kuning tua putus</b> = solusi yang benar untuk syarat awal di Lab (target). Tujuanmu: menimpakan kurva hitam ke garis ini.`],
  [WARNA.ungu, 'q', String.raw`<b>Bulatan ungu</b> = titik awal $(0,y(0))$.`]]);
isiLegenda('lg4', [
  [WARNA.hijau, '', String.raw`<b>Hijau</b> = $f_1$ dan <b>oranye</b> = $f_2$ (garis tipis).`],
  [WARNA.kuning, '', String.raw`<b>Kuning tua tebal</b> = Wronskian $W(x)$. Selama tidak menyentuh nol, $f_1$ dan $f_2$ bebas linear. Bila terus rata di nol, salah satunya hanyalah kelipatan yang lain.`]]);
isiLegenda('lg5', [
  [WARNA.hijau, 'q', String.raw`<b>Bulatan berwarna</b> = akar persamaan karakteristik di bidang kompleks. Sumbu mendatar = bagian real ($\mathrm{Re}$), sumbu tegak = bagian imajiner ($\mathrm{Im}$). Akar kembar menumpuk jadi satu titik.`],
  [WARNA.hijauMuda, 'q', String.raw`<b>Area hijau muda</b> ($\mathrm{Re}\lt0$) = solusi meluruh ke 0. Makin ke kiri makin cepat meluruh; makin jauh dari sumbu mendatar makin cepat bergelombang. Akar di kanan garis tegak membuat solusi membesar.`]]);
isiLegenda('lg6', [
  [WARNA.hijau, '', String.raw`<b>Kurva tebal</b> = solusi $y(x)$ (warna = kasus: hijau 1, kuning tua 2, oranye 3).`],
  [WARNA.abu, '', String.raw`<b>Abu-abu</b> = dua komponen yang dijumlahkan (kasus 1 dan 2). <b>Abu-abu putus</b> = selubung $\pm R\,e^{\alpha x}$, pagar yang membatasi gelombang (kasus 3).`],
  [WARNA.hitam, 'q', String.raw`<b>Bulatan hitam</b> = waktu $x$ yang berjalan; geraknya sama dengan balok di bawah.`]]);
isiLegenda('lg7', [
  [WARNA.hijau, 'q', String.raw`<b>Balok</b> = nilai $y$ saat itu (simpangan dari posisi seimbang), warna = kasus. Dinding dan zig-zag = pegas.`],
  [WARNA.abu, 'd', String.raw`<b>Garis putus</b> = posisi seimbang ($y=0$). Balok di kanan garis berarti $y\gt0$, di kiri berarti $y\lt0$.`]]);
isiLegenda('lg8', [
  [WARNA.hijau, '', String.raw`<b>Hijau tebal</b> = solusi total $y=y_h+y_p$.`],
  [WARNA.oranye, 'd', String.raw`<b>Oranye putus</b> = $y_p$, respons paksa. Ia bertahan dan mengikuti frekuensi gaya luar (keadaan tunak); saat resonansi amplitudonya terus membesar.`],
  [WARNA.abu, 'd', String.raw`<b>Abu-abu putus</b> = $y_h$, gerak bebas. Jika ada redaman ($B\gt0$) ia meluruh dan disebut transien.`],
  [WARNA.ungu, 'd', String.raw`<b>Ungu putus</b> = gaya luar $g(x)=F_0\cos\omega x$ sebagai pembanding.`],
  [WARNA.ungu, 'q', String.raw`<b>Bulatan ungu</b> = titik awal $(0,y(0))$.`]]);
isiLegenda('lg9', [
  [WARNA.hijau, '', String.raw`<b>Kurva hijau</b> = amplitudo respons paksa $R(\omega)=\frac{F_0}{\sqrt{(C-A\omega^2)^2+(B\omega)^2}}$ untuk setiap frekuensi gaya $\omega$.`],
  [WARNA.ungu, 'd', String.raw`<b>Garis ungu putus</b> = frekuensi alami $\omega_0=\sqrt{C/A}$. Saat $B=0$ kurva naik tak terhingga di sini: itulah resonansi.`],
  [WARNA.ungu, 'q', String.raw`<b>Bulatan ungu</b> = $\omega$ yang sedang dipilih dan amplitudo yang dihasilkannya.`]]);

// Kotak centang tambahan di bawah grafik (real time, tanpa refresh).
tambahCentang('c1b', [['res', WARNA.oranye, 'tampilkan garis putus: ruas kiri persamaan']]);
tambahCentang('c2', [['f12', WARNA.hijau, 'tampilkan f₁ dan f₂'], ['tgt', WARNA.kuning, 'tampilkan solusi MNA (target)']]);
tambahCentang('c3', [['wf', WARNA.hijau, 'tampilkan f₁ dan f₂']]);
tambahCentang('k2', [['comp', WARNA.abu, 'tampilkan komponen / selubung']]);
tambahCentang('n1', [['yp', WARNA.oranye, 'tampilkan yp (respons paksa)'], ['yh', WARNA.abu, 'tampilkan yh (gerak bebas)'], ['gx', WARNA.ungu, 'tampilkan gaya luar g(x)']]);

// Render rumus pada teks statis di index.html (elemen berkelas "tx"), lalu mulai.
document.querySelectorAll('.tx').forEach(el => { el.innerHTML = render(el.innerHTML); });
upd();
bangunSliderAkar();
requestAnimationFrame(bingkai);
