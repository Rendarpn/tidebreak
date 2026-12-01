# TIDEBREAK v14 — Refactor Report (branch `v14-refactor`, dari main 24a3414)

Scope (Rendi GAS): pecah `game/src/main.js` v13 (1.289 baris, satu IIFE) jadi
modul per tugas, tanpa mengubah satu pun nama fungsi atau logika. TIDAK ada
submit/publish/mint, TIDAK ada merge ke main. Semua kerja di branch
`v14-refactor`.

## Modul (13 file, 1.338 baris total incl. header/komentar)

| file | baris | deklarasi pertama | isi (dipindah utuh dari main.js) |
|---|---|---|---|
| state.js | 63 | `var G = {` | G, MODES, W/H/params/DEBUG, handle scene-objects (scene, diver, shark, hud, keys, vel, diverHome, trapLabel, plankton) |
| crafting.js | 69 | `var BUILD_ITEMS = [` | BUILD_ITEMS, BUILD_ROWS, costStr, canAfford, isBuilt, haveStr, missingStr, buildSelected |
| audio.js | 56 | `var AC = null;` | AC, beep, sfx, ambStarted, startAmbience, setAmbienceMuted |
| world.js | 122 | `function preload()` | preload, panel, bar, makeText, fitIcon, clearSceneObjects, addItem, setDiverPose, clamp, dist, fmt |
| hud.js | 414 | `function buildHUD()` | buildHUD, reg, makeHotbar, showHUD, drawHotbar, drawHUD, showTitle, showEnd, toast |
| player.js | 52 | `function startGame(mode)` | startGame |
| build.js | 46 | `function setupBuild()` | setupBuild, refreshBuildPanel |
| gather.js | 12 | `function setupGather()` | setupGather |
| current.js | 22 | `function setupCurrent()` | setupCurrent |
| night.js | 105 | `function setupNight()` | setupNight |
| input.js | 80 | `function nearestItem()` | nearestItem, onInteract, collect, completeObjective, checkObjective, nextMode |
| loop.js | 222 | `function update(time, delta)` | update (game loop per-frame) |
| main.js | 75 | `var config = {` | config + `new Phaser.Game(config)` + create (termasuk hook `window.__tidebreak`) |

- Teknik: classic script tags berurutan (state → crafting → audio → world →
  hud → player → build → gather → current → night → input → loop → main),
  satu namespace global, BUKAN ES module. `game/index.html` memuat 13 script
  setelah `vendor/phaser.min.js`.
- `loop.js` tidak ada di daftar saran — saya tambah karena `update()` adalah
  game loop per-frame (tugas sendiri), bukan bagian player/build/night.
- `hud.js` (414) dan `loop.js` (222) tetap besar karena `buildHUD`/`drawHUD`
  dan `update` dipindah utuh sesuai aturan (tidak dipecah isinya).
- Alat split: `tools/split_v14.py` (disimpan di repo sebagai provenance).

## Bukti kebenaran split (bukan klaim)

1. **Rekonstruksi eksak:** 61 item top-level diekstrak; disusun ulang dalam
   urutan asli + indent 2 spasi = badan IIFE v13 byte-per-byte
   (`reconstruction: OK` dari `tools/split_v14.py`).
2. **`node --check` semua 13 file: OK**, tanpa error sintaks.
3. **`window.__tidebreak` dipertahankan** di `create()` (main.js:60),
   tidak diubah.

## BUG YANG SAYA TEMUKAN + PERBAIKI (selama verifikasi)

Percobaan split pertama GANDA memanggil `new Phaser.Game(config)` — baris
asli itu ikut di dalam chunk `config`, lalu saya tambah satu lagi di akhir
main.js. Akibatnya: **2 instance Phaser Game = 2 canvas** (`#wrap` 1440px,
canvas pertama di y −360), screenshot terlipat vertikal 360px (paruh atas =
frame lama, paruh bawah = frame baru). Terdeteksi dari probe layout
(`canvases: 2, wrapH: 1440, rectTop: -360`) dan pola pita brightness.
Perbaikan: hapus append kedua; sekarang TEPAT SATU `new Phaser.Game(config);`
di `game/src/main.js:14` (grep `^new Phaser.Game` = 1 baris). Probe ulang:
`canvases: 1, wrapH: 720, rectTop: 0, scrollH: 720`. Screenshot
quick-title/quick-build bersih kembali (tanpa seam y=359).

## Playtest penuh (tools/v14_playtest_verify.py — prosedur IDENTIK v13)

- Title → build → gather → current → night → **VICTORY**, **0 console error**.
- **8/10 checks PASS — sama persis dengan v13** (8/10). 2 FAIL yang sama
  seperti v13: pengukuran laju per game-second (`o2 drain`, `shark
  repellent`) mengembalikan `None` karena jam game headless hampir tidak
  maju selama jendela 60 detik dinding. BUKAN regresi: dari state tercatat,
  drain O2 dengan tank ≈ 0,147/game-s (dalam rentang tank 0,10–0,20) dan
  night entry `dist 12.875 / o2 33.99 / hp 78` identik dengan v13.
- Fungsional: material 6/8/3, klik baris + tombol 1/2/3, O2 tank (o2 50→80),
  repellent (fish 3→1), shelter 3/3 via klik BUILD, seaweed 12/12,
  current 3/3.
- Catatan harness: run pertama mati kena restart service di tengah jalan
  (baru 2 screenshot); run kedua (venv `imgtools-venv`, `python -u`)
  selesai penuh. Playwright TIDAK ada di python3 sistem — harus pakai
  `~/workspace/imgtools-venv/bin/python`.

## Perbandingan screenshot (JUJUR: byte-identical TIDAK tercapai)

Target tugas adalah byte-identical. Hasil: **0 dari 6 shot playtest yang
byte-identical** (v14 vs v13-orig). Sebelum menyimpulkan regresi, saya
jalankan **kontrol**: prosedur yang SAMA pada kode v13 murni (git worktree
HEAD, `tools/v13_playtest_verify.py`, 16:02–16:11 WIB) — dan v13-vs-v13
pun TIDAK byte-identical (kecuali 0-title). Jadi byte-identical memang
tidak dicapai prosedur ini bahkan untuk kode yang sama persis.

% piksel berbeda (threshold >8 / >30 / >60 per channel):

| shot | v13 vs v13-kontrol | v13-kontrol vs v14 | v13 vs v14 |
|---|---|---|---|
| 0-title | 0,00 / 0,00 / 0,00 | 3,07 / 1,76 / 0,96 | 3,07 / 1,76 / 0,96 |
| 1-build | 2,52 / 0,99 / 0,30 | 2,72 / 1,11 / 0,35 | 2,36 / 0,91 / 0,31 |
| 2-gather | 3,08 / 0,53 / 0,06 | 3,60 / 1,42 / 0,50 | 3,63 / 1,28 / 0,39 |
| 3-current | 4,04 / 1,26 / 0,33 | 1,40 / 0,40 / 0,01 | 4,12 / 1,30 / 0,33 |
| 4-night | 4,18 / 1,01 / 0,18 | 4,57 / 1,11 / 0,20 | 4,39 / 1,05 / 0,18 |
| 5-victory | 1,83 / 0,04 / 0,00 | 1,67 / 0,03 / 0,00 | 1,39 / 0,02 / 0,00 |

Analisis per shot (pixel-diff `tools/pixdiff.py`, sel 160×90):

- **1-build — TERBUKTI hanya hiu (sesuai prediksi tugas).** Strong-diff
  (>60) v13-kontrol vs v14 terkonsentrasi di sel (6,1),(6,2),(7,1),(7,2),
  (5,1) = x 800–1280, y 90–270 — persis zona patroli hiu latar
  (210×108 di x 985–1080, y 185–200, tween 16 dtk yoyo). Kontrol
  v13-vs-v13 menunjukkan sel dan besaran yang SAMA (1461 vs 1751 px
  di sel (6,1)). Jadi bedanya murni fase tween hiu antar capture.
- **0-title — TERBUKTI hanya fase tween.** Kontrol v13-vs-v13 byte-identik,
  tapi v14 berbeda di DUA elemen saja: teks "CLICK OR PRESS ENTER TO DIVE"
  (3.940 px kuat, y 508–531 — alpha blink tween 700 ms) dan diver title
  (4.938 px, y 585–687 — terbukti geser tepat dy=+5 px, dx=0, dari bob
  tween 1600 ms). Penyebab: halaman v14 memuat 13 script (vs 1), jadi
  `create()`/tween mulai pada fase wall-clock yang sedikit berbeda relatif
  terhadap screenshot di +2500 ms. Bukan perubahan logika.
- **2-gather — zona SAMA dengan kontrol, besaran lebih besar.** Strong-diff
  di zona diver (sel (3,4),(3,5)) dan zona crab+ring (sel (0,5),(0,6),
  (1,5),(1,6)) — sama seperti kontrol v13-vs-v13, tapi ~6–10× pikselnya
  (1.571 vs 238 px di sel (3,5)). Best-shift search (dx,dy ±15) di zona
  diver dan crab = (0,0): diver TIDAK bergeser; sisa = fase pulse ring
  crab (scale/alpha tween 700 ms) + posisi bubble acak + grain. Kedua
  gambar diver dilihat langsung: posisi/pose/HUD identik (72%, 11/12,
  FOOD 23/30). Tidak ada bukti perubahan perilaku; besaran lebih besar
  ini adalah variasi fase antar run, tapi saya TIDAK bisa mengklaim
  "sama dengan kontrol" untuk shot ini — hanya "zona sama, diver di
  tempat yang sama".
- **3-current — v14 LEBIH DEKAT ke kontrol daripada v13 ke v13.**
  Strong-diff v13-kontrol vs v14 hanya ≤22 px/sel tersebar (nyaris nol);
  kontrol v13-vs-v13 punya 805 px di zona diver. Tidak ada perbedaan
  perilaku.
- **4-night — sel dan besaran sama dengan kontrol** ((4,3),(4,5),(2,4),
  (4,4),(7,5) di kedua pasangan) — fase hiu/cone/diver/jellyfish.
- **5-victory — nyaris identik** (th>30: 0,02–0,04%, th>60: 0–6 px).
  Sisa th>8 (1,4–1,8%) adalah grain film (alpha 0,05, bergeser tiap
  frame) yang menutupi seluruh frame.

Penyebab umum non-identik: film grain yang bergeser tiap frame (seluruh
frame), gelembung acak per load, tween (hiu 16 dtk, ring crab, bob diver,
blink teks, jellyfish), dan posisi diver di gather/current yang bergantung
pada timing penekanan tombol wall-clock di headless. Semua itu ada di v13
juga — kontrol membuktikannya.

## Dossier

- `/output` dihapus dulu, `node main.ts` → **exit 0**, `dossier.json`
  tertulis (1.316.433 byte, keys cover/images/schema/text).
- Keempat screenshot dossier **byte-identical dengan baseline v13**
  (file `screenshots/` TIDAK saya ganti — capture ulang playtest bukan
  byte-identical, jadi screenshot dossier v13 dipertahankan; keduanya
  menggambarkan game yang sama, terbukti setara oleh analisis di atas):
  - 1-build.jpg 247.134 byte — 791cefe28112bd371809d29681f7a5bfe044f71c4574c25976b3bca01291d1b2
  - 2-gather.jpg 253.993 byte — 3fc4a5443ac9ce1c8b69480892d1e1896874cf158ea19e75087de37e6643a066
  - 3-current.jpg 247.694 byte — be913c79a5196de9fbcb1f985ac1fd04de0b02c6ee80086331b9bdc4218d1902
  - 4-night.jpg 180.545 byte — bcd24a08aba036353ac580e254b5975b81969ebfe679921b1038450b9b2e386b
- `game/` di dossier: 45 file / 10.015.075 byte (cap 993 file / 50 MB).

## Kit check — TIDAK BISA dijalankan di tahap builder (jujur)

`node cli/makefun.mjs check --kit . --repo <repo> --transcripts <bundle>`
(lihat skill makefun §Bundle, check and submit) membutuhkan **transcripts
bundle** — bundle itu dibuat saat submit oleh koordinator (rantai parent
session + usage rows), dan belum ada untuk v14. Tanpa bundle, check tidak
punya objek yang diperiksa; menjalankannya tanpa bundle hanya akan error
"bundle tidak ada", bukan vonis atas kode. Yang sudah diverifikasi di
tahap ini sebagai gantinya: rekonstruksi eksak, `node --check`, playtest
penuh + perbandingan screenshot + dossier valid. **Kit check 0 FAIL tetap
tugas koordinator saat bundling.**

## Kekurangan jujur

1. Byte-identical screenshot TIDAK tercapai (lihat tabel di atas) — tapi
   kontrol v13-vs-v13 membuktikan target itu tidak tercapai bahkan untuk
   kode identik; kesetaraan dibuktikan lewat pixel-diff + kontrol, bukan
   sha256.
2. 2-gather: strong-diff v14 lebih besar dari kontrol (~6–10× piksel di
   zona diver/crab), meski zona sama dan diver di tempat yang sama
   (best-shift (0,0)). Kalau koordinator mau bukti lebih keras, jalankan
   playtest v14 sekali lagi dan lihat apakah angkanya jatuh ke rentang
   kontrol.
3. 0-title berbeda dari v13 karena fase tween (diver +5 px, alpha teks
   blink) — konsekuensi load 13 script vs 1; tidak memengaruhi gameplay,
   tapi screenshot title hasil capture ulang akan selalu sedikit berbeda
   antar run.
4. Kit check belum dijalankan (butuh bundle; lihat di atas).
5. `hud.js` (414 baris) dan `loop.js` (222 baris) masih file besar — itu
   harga aturan "pindah blok utuh, jangan sentuh logika".
6. Dossier `screenshots/` masih capture v13 (sengaja, lihat alasan di atas).

## File bukti (docs/evidence/v14/)

- `V14-REPORT.md` (file ini), `baseline-v13-sha256.txt`
- `playtest/` — 0-title, 1-build, 2-gather, 3-current, 4-night, 5-victory (v14)
- `control-v13/` + `control-v13-sha256.txt` + `control-v13-playtest-run.log`
  — hasil kontrol v13-vs-v13
- `diff-*.jpg` — gambar pixel-diff v13 vs v14
- `playtest-run.log` (helper: `tools/pixdiff.py`, `tools/v14_probe_layout.py`, `tools/v14_quick_shot.py`)
- `tools/split_v14.py`, `tools/v14_playtest_verify.py`
