# TIDEBREAK v14 — Verifikasi Koordinator (independen, bukan laporan builder)

Branch `v14-refactor`, commit builder `a73490b` + commit ini (screenshot v14 segar +
dossier regenerasi). Main TIDAK disentuh (24a3414). TIDAK ada submit/publish/mint.
Selesai 1 Des ~23:30 WIB — jauh sebelum batas 03:00 WIB.

## 1. Rekonstruksi eksak — TERBUKTI SENDIRI
Saya jalankan ulang `tools/split_v14.py` terhadap `main.js` v13 murni (dari git,
di scratch dir): `reconstruction: OK`, dan ke-13 modul hasil split
byte-identical dengan file di branch. Kode dipindah utuh, tidak ada yang
diubah/ditambah/dikurangi (selain dedent + hapus pembungkus IIFE).

## 2. Outline modul — SAYA CEK SENDIRI
13 script tag berurutan di `game/index.html` (state → … → loop → main), satu
namespace global, BUKAN ES module. Deklarasi pertama tiap file:
state.js `var G = {`, crafting.js `var BUILD_ITEMS = [`, audio.js `var AC = null;`,
world.js `function preload()`, hud.js `function buildHUD()`, player.js
`function startGame(mode)`, build.js `function setupBuild()`, gather.js
`function setupGather()`, current.js `function setupCurrent()`, night.js
`function setupNight()`, input.js `function nearestItem()`, loop.js
`function update(time, delta)`, main.js 75 baris `var config = {`.
`node --check` ke-13 file lolos. Tepat SATU `new Phaser.Game(config)`
(main.js:14). Hook `window.__tidebreak` dipertahankan.

## 3. Playtest penuh SAYA SENDIRI (tools/v14_playtest_verify.py, venv)
Title → build → gather → current → night → VICTORY, 0 console error.
8/10 checks PASS — sama persis dengan v13 (dan run builder). 2 FAIL yang sama:
pengukuran laju headless (o2 drain, shark repellent) mengembalikan None karena
jam game headless hampir tidak maju — keterbatasan pengukuran, BUKAN regresi.
Night entry identik v13 (dist 12.875, o2 33.99, hp 78). Fungsional: material
6/8/3, klik baris + 1/2/3, O2 tank 50→80, repellent fish 3→1, shelter 3/3,
seaweed 12/12, current 3/3. Log: `playtest-run-koordinator.log`.

## 4. Screenshot — JUJUR: byte-identical TIDAK tercapai, TAPI terbukti noise
Semua sha256 capture segar berbeda dari v13 (sama seperti kontrol v13-vs-v13
builder). Pixel-diff SAYA (threshold >8/>30/>60, mean_abs):
- Mine-v14 vs dossier v13: 1-build 2.10/0.53/0.15, 2-gather 13.70/0.88/0.15,
  3-current 8.88/1.51/0.34, 4-night 9.52/2.45/0.78.
- KONTROL v13-murni vs dossier v13: 2-gather 13.59/1.00/0.29, 3-current
  8.53/1.35/0.33, 4-night 9.39/2.40/0.77, 1-build 2.52/0.99/0.30.
- Mine-v14 vs KONTROL v13: 1-build 2.68, 2-gather 3.27, 3-current 1.65,
  4-night 4.34 (>8).
Kesimpulan: file dossier v13 membawa offset encoding low-level yang seragam
(mean_abs ~4-5) terhadap SEMUA capture playtest segar — termasuk kontrol v13
murni. Capture v14 segar mengelompok dengan kontrol v13 (~3-4%), bukan
menyimpang. >30/>60 kecil dan hanya di zona animasi (gelembung, tween,
grain). Dengan mata saya sendiri: 2-gather dan 4-night v14 identik isi
dengan v13 (diver, HUD, crab+ring, hiu+cone+mata menyala). Ikan hotbar ×1
vs ×3 di 2-gather adalah timing trap (kontrol v13 juga ×1).
CATATAN: tabel builder (2-gather 3.63% vs dossier) TIDAK bisa saya reproduksi
dengan tools/pixdiff.py yang di-commit — hitungan ulang saya: builder-v14 vs
dossier = 13.62% (>8), sama seperti kontrol. Kesimpulan builder (tidak ada
perbedaan perilaku) tetap benar; angkanya saja yang berbeda metode.

## 5. Dossier — regenerasi dari capture v14 segar (commit ini)
screenshots/ diganti capture playtest saya: 1-build 247.105, 2-gather 257.157
(re-encode Pillow q80 dari 276.195, preseden v11), 3-current 256.673,
4-night 180.907 — semua < 262.144. /output dihapus, `node main.ts` exit 0,
dossier.json tertulis (1.333.069 byte), schema makefun/dossier/v1, 4 gambar,
sha256 keempatnya cocok, cover 0.

## 6. Kit check — BELUM BISA (jujur)
Butuh transcripts bundle yang baru dibuat saat submit. Tetap tugas saat
bundling. Pengganti yang terverifikasi: rekonstruksi eksak + node --check +
playtest + pixel-diff + kontrol + dossier valid.

## Kekurangan jujur
1. Byte-identical sha256 TIDAK tercapai (lihat §4) — tapi kontrol membuktikan
   itu noise prosedur + encoding file dossier, bukan perubahan perilaku.
2. 2-gather dan 3-current mepet cap (sisa ~5 KB) — sama seperti v13.
3. hud.js (414) dan loop.js (222) masih besar — harga aturan pindah utuh.
4. Kit check belum jalan (butuh bundle).

## Vonis koordinator: v14 DITERIMA (dengan catatan §4/§6 di atas)
Refactor terbukti tidak mengubah perilaku game. Siap diajukan ke Rendi untuk
dipilih vs v13. JANGAN merge ke main tanpa kata Rendi.
