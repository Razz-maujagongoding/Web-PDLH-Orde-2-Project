# PDLH Ordo 2

Simulator interaktif untuk persamaan diferensial linear ordo 2 berkoefisien konstan,
`A y'' + B y' + C y = g(x)`. Homogen (`g = 0`) sebagai contoh utama, lalu tak homogen
(`g = F0 cos(wx)`) dengan resonansi. Hanya HTML, CSS, dan JavaScript: tidak perlu install apa pun.

## Cara menjalankan
Taruh tiga file dalam satu folder, lalu buka `index.html` (klik dua kali). Untuk hosting gratis,
unggah ketiganya ke repository GitHub publik dan aktifkan GitHub Pages.

## Isi folder
| File | Isi |
| --- | --- |
| `index.html` | Kerangka halaman dan semua teks penjelasan. Teks berkelas `tx` boleh berisi rumus LaTeX di antara `$...$`. |
| `style.css` | Tampilan. Warna tema ada di blok `:root` paling atas. |
| `script.js` | Seluruh logika. Bagian-bagiannya diberi judul `=== N.` dan peta isinya ada di komentar paling atas. |
| `tutorial.js` | Popup video tutorial (fitur tambahan, berdiri sendiri). Pengaturan ada di blok `KONFIG` paling atas. |
| `tutorial.css` | Tampilan popup video. Semua kelasnya berawalan `tut-`. |
| `tutorial.mp4` | Video tutorial buatanmu (kamu sediakan sendiri, lihat bagian di bawah). |

## Peta `script.js`
1. Konfigurasi: `WARNA`, `BATAS`, `TEMA_SOAL`, tabel simbol LaTeX
2. Format angka: `angka()` (notasi ilmiah otomatis), `jumlahSuku()`
3. Renderer LaTeX ke MathML: `tex()`, `render()`
4. Model matematika: `hitungModel()` (homogen), `hitungTakHomogen()`
5. Penjelasan: `rumus()`, `langkah()`, `penjelasanFisis()`, `langkahTakHomogen()`
6. Mesin grafik: `Grafik()`
7. sampai 11. Satu bagian per tab
12. Navigasi, animasi, inisialisasi

## Video tutorial (popup saat web dibuka)
Saat web dibuka, muncul jendela video tutorial. Fiturnya: putar/jeda, mundur dan maju 10 detik, geser posisi, suara dan bisu,
**Lewati** (tutup), **Kecilkan** (video mengecil ke pojok dan tetap berjalan, jadi web bisa dipakai sambil mendengarkan),
**Perbesar**, **hanya suara** (🎧, video disembunyikan tetapi suara jalan), dan **layar penuh**. Pintasan: Esc = kecilkan, Spasi = putar/jeda.
Setelah dilewati, tombol kuning **▶ Tutorial** di pojok kanan bawah membuka video lagi.

Cara memasang video:
1. Ekspor videomu sebagai **MP4 (H.264 + AAC)** dan beri nama `tutorial.mp4`.
2. Taruh di folder yang sama dengan `index.html`. Kalau namanya lain, ubah `KONFIG.video` di `tutorial.js`.
3. Kalau file lebih dari 25 MB, unggah ke GitHub **lewat Git atau GitHub Desktop**, bukan tombol Upload di browser (batasnya 25 MB per file).
   Batas via Git: peringatan di atas 50 MB, ditolak di atas 100 MB.
4. Opsional: gambar sampul `tutorial.jpg`, lalu isi `KONFIG.poster: 'tutorial.jpg'`.

Pengaturan di `KONFIG` (`tutorial.js`): `video`, `poster`, `judul`, `tampilOtomatis` (false = tidak muncul sendiri),
`cobaPutarOtomatis`, dan `loncat` (detik untuk tombol mundur/maju).
Catatan: browser memblokir video bersuara yang diputar otomatis, jadi pengunjung menekan **Tonton tutorial** sekali.
Pilihan "Jangan tampilkan lagi" disimpan di `localStorage` browser masing-masing.

## Yang sering diubah
- **Warna garis grafik:** objek `WARNA` di `script.js`.
- **Batas nilai input Lab:** objek `BATAS` di `script.js`.
- **Kalimat solver atau penjelasan fisis:** bagian 5. Di dalam `String.raw` tulis LaTeX dengan satu garis miring terbalik (`\frac`); di template biasa dua (`\\frac`).
- **Teks halaman:** `index.html`. Di dalam rumus, tulis `<` sebagai `\lt` dan `>` sebagai `\gt`.
- **Menambah simbol LaTeX:** tambahkan baris pada `YUNANI`, `SIMBOL`, atau `NAMA_FUNGSI`.
- **Menambah grafik:** buat `<canvas id="...">` di `index.html`, lalu `const g = Grafik($('id'))` dan isi `g.curves` dan `g.pts`.

## Catatan teknis
- Semua turunan dihitung dari rumus eksak, bukan beda hingga.
- Akar kuadrat memakai rumus stabil (akar besar dulu, akar kecil dari rumus Vieta) supaya tidak hilang karena pengurangan dua bilangan hampir sama.
- Angka tampil dengan 4 angka penting; nilai sangat kecil atau besar ditulis dalam notasi ilmiah, bukan dibulatkan menjadi 0.
- Langkah "Cek hasil" memakai angka yang benar-benar tertulis pada jawaban, sehingga tidak bisa menyatakan "cocok" padahal tidak.
- Rumus dirender ke MathML bawaan browser (Chrome, Edge, Firefox, Safari versi terbaru). Tanpa internet pun tetap jalan; hanya font Google yang diganti font cadangan.
- Riwayat soal di Bank Soal disimpan di `localStorage` browser.
