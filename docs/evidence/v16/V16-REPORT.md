# TIDEBREAK v16 — RAME (score/rank, jellyfish threat, night cone fade)

Branch: `v16-rame` (dari `main` f51c520). PENANTANG v15, bukan pengganti otomatis.
Tidak ada merge ke main, tidak ada submit/publish/mint. Submission v15
(01a232c7) tidak disentuh.

## 1. Yang diubah (TIGA scope saja)

### 1.1 SKOR + RANK di HUD — `state.js`, `hud.js`, `input.js`, `crafting.js`, `player.js`
- `G.score = 0` (reset tiap masuk adegan build), `addScore(n)`, `rankFor(s)`:
  0–99 NOVICE, 100–249 DIVER, 250–499 EXPERT DIVER, 500+ MASTER DIVER.
- +10 per item yang dikumpulkan (semua jenis, di `collect()`), +50 per build
  selesai (ketiga item menu, di `buildSelected()`), +25 per adegan yang
  selamat (build/gather/current di `checkObjective()`, night di kemenangan).
- Chip SCORE + RANK di HUD keempat adegan (panel + teks, tidak menutupi
  elemen HUD yang sudah ada); skor akhir + rank juga tampil di layar
  VICTORY. Tidak ada mekanik menang/kalah, O2, health, food, atau drain
  yang diubah.
- Jalur skor playtest penuh: 170 (17 material) → 220 (O2 tank) → 270
  (repellent) → 345 (shelter +25 adegan) → 455 (11 seaweed) → 500
  (12 seaweed +25 adegan +10 crab — crab ikut keambil sweep E di dekat
  tuft (180,520)) → 555 (3 item current +25 adegan) → **580 VICTORY**
  (+25 night), rank akhir **MASTER DIVER**.
- Probe lebar teks: semua chip skor/rank di dalam panelnya (build ≤1006,
  gather ≤1264, current ≤500, night ≤560).

### 1.2 UBUR-UBUR jadi ancaman nyata (gather) — `gather.js`, `loop.js`, `state.js`, `world.js`
- 3 ubur-ubur sprite di air terbuka: (430,210), (640,180), (1150,300).
  Jarak ke tuft/seaweed, crab, dan spawn terdekat >140 px — diver selalu
  bisa menghindar. (Catatan: dua ubur-ubur ungu di kiri adalah lukisan
  plate `bg-day.jpg`, bukan sprite; posisi sprite pertama sempat (200,300)
  dan menumpuk di atas salah satunya — dipindah ke (430,210) supaya
  terbaca sebagai ubur-ubur sendiri.)
- Sentuhan diver–ubur-ubur: **-5 HP**, cooldown **1 detik**, radius 55 px.
- Peringatan: ubur-ubur terdekat berkedip (alpha 0,55–1,0) + teks
  "⚠ JELLYFISH — AVOID!" mengikuti diver saat jarak <190 px.
- Bukti playtest: warning terlihat (diver 640,260), sting 92→87 HP
  (-5 tepat), tidak ada hit kedua dalam 1 detik (cooldown jalan).
  Game tetap menang (VICTORY, health akhir 78%).

### 1.3 CONE MALAM luruh lebih awal — `loop.js` saja (adegan night)
- Disc beam: penuh sampai 45%, lalu smoothstep ke 0 di **~72%** panjang
  beam (v11: penuh sampai 70%, baru 0 TEPAT di moncong). Plankton 1000
  kini ikut luruh pada kurva yang sama (sebelumnya alpha datar 0,95
  sampai ke moncong). Densitas plankton 1000 TIDAK diubah, arah cone
  TIDAK diubah, mata hiu yang menyala TIDAK disentuh.
- Wash kepala diperkecil (r115/70 → r60/40, alpha 0,05/0,07 → 0,03/0,04)
  supaya tepinya berhenti ~30 px sebelum moncong.
- Bukti visual (zoom `v16-zoom-night-nose.jpg`): v15 moncong + mulut
  tertutup cahaya emas + bintik plankton; v16 garis moncong bersih dan
  tajam, mata oranye tetap menyala, beam tetap jelas mengarah ke hiu.

## 2. Verifikasi

Playtest penuh (Playwright, Chromium 1148, HTTP lokal):
`tools/v16_playtest_verify.py` → `docs/evidence/v16/playtest-run.log`
- **VICTORY tercapai, 0 console error, 20/22 cek PASS.**
- 2 FAIL yang sama-sama artefak headless yang sudah dikenal dari v15
  (bukan regresi v16 — kode drain/shark TIDAK disentuh diff ini):
  "O2 drain slowed" dan "shark slower with repellent", keduanya
  `None` (0,00 game-second dalam jendela 60 detik wall — jam game
  headless macet). Bukti fungsionalnya tetap lolos: flag O2 tank +
  O2 50→80, flag repellent + DIST/shark, dan VICTORY.
- Semua cek v16 lolos: skor di tiap tonggak (170/220/270/345/455/500/
  555/580), chip skor di dalam panel, warning jellyfish, sting -5 HP,
  cooldown, VICTORY.

Dossier (4 JPG baru di `screenshots/`, dari playtest v16):
| file | byte | sha256 |
|---|---|---|
| 1-build.jpg | 253.387 | f97f8e918decd2028cc0817c86a7ef6f1a286faa737aa94a26e02c604cbced4f |
| 2-gather.jpg | 258.372 | b4722ff99c6f3fcfa66b3af1eb63d09ca1b5d26291dba12a46cde04fd853f4c0 |
| 3-current.jpg | 259.523 | ce9d15d0491f5f9a475c1fd9df4d9ba133f7f4b677e9ddfbaee82a2fe00b46 |
| 4-night.jpg | 185.824 | df50356b66498522afe9cd899ef47e678c0055b792bd15ae3b48cb227cb57a42 |
- Semua < 262.144 byte (2-gather hasil capture 281.557 → re-encode
  Pillow q78 → 258.372, supaya ada margin dari cap).
- Regenerasi: `rm -rf /output && node main.ts` exit 0, menulis
  `/output/dossier.json` (1.359.846 byte, schema `makefun/dossier/v1`,
  cover 0, 4 gambar). sha256 keempat file di dossier == sha256 file di
  disk (salinan dossier: `docs/evidence/v16/dossier-v16.json`).

Judge-view: `docs/evidence/v16/judge-view-sheet-v16.jpg` (768×600,
cover 768×432 + 3 panel 256×144) — dilihat sendiri: cover terbaca
(build + chip SCORE 170 / RANK: DIVER), ketiga panel kecil terbaca
(gather: warning + ubur-ubur; current: diver + SCORE 500;
night: cone luruh + hiu).

Perbandingan v15 vs v16: `docs/evidence/v16/v16-compare-{build,gather,night}.jpg`
(stack penuh) + `v16-zoom-gather-threat.jpg` + `v16-zoom-night-nose.jpg`
+ versi 300 px (`v16-{1-build,2-gather,4-night}-300.jpg`).

## 3. Vonis jujur v16 vs v15

### Kriteria 1 — game survival lengkap di screenshot: SERI (v16 tidak merusak, sedikit menambah)
Keempat adegan sama persis dengan v15 kecuali tambahan chip skor di
pojok HUD. Tidak ada adegan yang hilang, tidak ada elemen yang
tertutup. Chip skor kecil dan konsisten — di 300 px masih terbaca
("SCORE 170" di cover). Bukan lompatan, tapi juga bukan kemunduran.

### Kriteria 2 — kedalaman / RAME: v16 LEBIH BAIK, dengan bukti
- Skor + rank memberi alasan bermain ulang dan progres yang terbaca di
  SEMUA screenshot (bukan cuma satu adegan): 170 → 455 → 500 → 555 →
  580 MASTER DIVER di layar victory. Ini sistem baru yang nyata,
  bukan label tempelan — skornya dihitung dari aksi pemain.
- Ubur-ubur gather berubah dari hiasan jadi ancaman kedua yang nyata
  (-5 HP, cooldown, peringatan) — adegan gather kini punya bahaya
  sendiri selain O2, dan playtest membuktikan pemain bisa menghindar
  dan tetap menang.
- Cone malam memperbaiki cacat yang Rendi tunjuk langsung: moncong
  hiu kini bersih (zoom berdampingan membuktikannya), mata tetap
  menyala, beam tetap mengarah ke hiu.

### Apakah v16 layak submit menggantikan v15? YA, dengan catatan
v16 JELAS lebih baik dari v15 di kriteria 2 dan tidak lebih buruk di
kriteria 1 — tiga perubahan semuanya terbukti lewat screenshot
berdampingan, bukan klaim. Catatan jujur: peningkatannya inkremental,
bukan transformasi — skor/rank adalah sistem kecil, ancaman ubur-ubur
hanya di satu adegan, dan cone adalah perbaikan visual satu titik.
Kalau patokannya "harus jauh lebih baik", v16 itu "lebih baik dengan
bukti", bukan "jauh lebih baik". Keputusan submit tetap di tangan Rendi
(gas per entry) — latest-wins: jangan submit sebelum Rendi bilang gas.

## 4. Kekurangan yang tersisa
1. Dua cek laju headless (O2 drain, shark repellent) tetap tidak bisa
   diukur di headless (None) — sama seperti v15; efeknya hanya terbukti
   lewat flag + perilaku, bukan laju terukur.
2. Sprite ubur-ubur gather berwarna cyan pucat dan agak hilang di
   latar sinar matahari yang terang — ancaman paling terbaca lewat
   banner peringatan merah, bukan lewat ubur-uburnya sendiri.
   (Di night scene sprite yang sama terbaca jelas karena latar gelap.)
3. 2-gather dossier 258.372 byte — di bawah cap tapi mepet (margin
   3.772 byte); kalau ada re-capture, cek ulang cap.
4. Skor build-material (+10 per material, 170 poin) membuat rank
   naik cepat — MASTER DIVER tercapai di akhir current (500), jadi
   rank malam tidak lagi naik (sudah mentok). Ambang rank mungkin
   perlu dinaikkan kalau skor mau jadi progres jangka panjang.
5. Toast panjang sesudah build masih menumpuk hotbar sebentar
   (perilaku v14 yang sudah ada, tidak muncul di screenshot dossier
   karena msgT=0,01).
6. Label "ROPE ×3 ✓" di build masih sedikit menumpuk slot hotbar 6
   (warisan v15, bukan v16).

## 5. File
- Kode: `game/src/{state,hud,input,crafting,player,gather,loop,world}.js`
  (8 file, +110/-16 baris vs main).
- Tools: `tools/v16_playtest_verify.py`, `tools/v16_judge_sheet.py`,
  `tools/v16_compare.py`.
- Bukti: `docs/evidence/v16/` (playtest + log + dossier-v16.json +
  judge-view-sheet-v16.jpg + compare/zoom + 300px).
- Dossier: `screenshots/{1-build,2-gather,3-current,4-night}.jpg`.
