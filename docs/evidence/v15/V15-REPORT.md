# TIDEBREAK v15 — Cover Punch-up Jalur A (builder report)

Branch `v15-cover` (dari `v14-refactor` 7b5e88c). Hanya adegan build yang
diubah; tidak ada perubahan mekanik/cost/efek. Tidak ada submit/publish.

## 1. Perubahan (tepat 3 + 1 penyesuaian posisi yang terpaksa)

### 1.1 Hiu lebih besar dan jelas — `game/src/build.js`
- Baris ~15: `scene.add.image(1080, 185, 'shark-half').setDepth(2).setDisplaySize(210, 108).setAlpha(0.42)`
  → `scene.add.image(1050, 200, 'shark-half').setDepth(2).setDisplaySize(315, 162).setAlpha(0.6)`
  (1,5x, alpha 0,42 → 0,6). Depth tetap 2 (di bawah dome 4 / diver 10).
- Tween: `x: 985, y: 200` → `x: 1010, y: 214` (16 dtk, yoyo, Sine.inOut).
  Jarak patroli dipersempit supaya ujung kiri hiu (≥852) tidak menabrak
  banner (berakhir x840) dan ujung kanan (≤1207) tidak menabrak kompas
  (mulai x1202 — celah 5 px di titik terjauh; kompas depth HUD 40 di atas
  hiu depth 2, jadi kalaupun bersentuhan yang tertutup hanya ujung ekor).
- Hiu tetap patroli horizontal di air terbuka kanan-atas, tidak menukik
  ke diver/dome. Mulut terbuka + mata menyala memang terbaca mengancam —
  itu tujuannya — tapi orientasi/posisinya patroli, bukan menyerang.

### 1.2 Teks menu build lebih besar — `game/src/hud.js`, `game/src/crafting.js`
- `hud.js` judul `BUILD MENU`: 26 px → 30 px.
- Baris item (`BUILD_ROWS` 228/320/412, kotak 86 px, panel 24,180,300,420
  TIDAK berubah; zona klik TIDAK berubah):
  - nama item: 19 px → 21 px (bukan 23 px — lihat di bawah)
  - cost: 15 px → 17 px; prefix `Cost:  ` dihapus di `drawHUD`
    (`T.rowCost.setText(costStr(it2))`) karena di 17 px akan overflow
  - fx: 13 px → 14 px; have: tetap 13 px (lihat di bawah)
  - offset dalam baris: judul +4, cost +29, fx +49, have +67
- `crafting.js` — HANYA string tampilan fx yang dipendekkan (efek/mekanik
  TIDAK berubah):
  - shelter: `Air pocket: +25% O2, refill inside` → `Air pocket: +25% O2 inside`
  - o2tank: `O2 +30% now, drain 30% slower` → `O2 +30%, drain 30% slower`
  - repel: `Shark hunts 40% slower at night` → `Shark 40% slower at night`
- `crafting.js` `haveStr`: join `'   '` → `' '` dan suffix `'  ✓ READY'` →
  `' ✓ READY'` (tampilan saja; nilai TIDAK berubah).
- Kenapa 21 px bukan 23 px, dan have tetap 13 px — diukur langsung di game
  hidup (`tools/v15_width_probe.py`, kotak baris berakhir x314, panel x324):
  - Judul 23 px: `3 · SHARK REPELLENT` tepi kanan 307; sesudah dibangun
    (+` ✓`) jadi ~333 → overflow. Di 21 px: maks 308 (dengan ✓).
  - Have 14 px: `ROCK 6/6 METAL 8/4 ROPE 3/2 ✓ READY` tepi kanan 342 →
    melewati panel (324). Di 13 px + spasi tunggal: maks 303.
  - Hasil akhir probe: rowTitle maks 308, rowCost maks 305, rowFx maks 229,
    rowHave maks 303 — semua di dalam kotak baris (314). Banner:
    `SHARK PATROLS AT NIGHT` x427..753, `NIGHT IN 9H 13M` x506..674 —
    di dalam panel banner (340..840).

### 1.3 Banner ancaman besar — `game/src/hud.js`
- Chip kecil v13 dihapus: teks `SHARK PATROLS AT NIGHT` 12 px di (1098,67)
  + `NIGHT IN 9H 13M` 19 px di (1098,85) + panel (1000,60,196,58).
- Diganti banner merah: panel (340,156,500,62), fill 0xc81e1e alpha 0,92,
  stroke emas 0xffd76a; teks `SHARK PATROLS AT NIGHT` 24 px putih di
  (590,163) + `NIGHT IN 9H 13M` 20 px kuning di (590,190), center.
- Posisi: di bawah panel health/food (berakhir y148, celah 8 px), di atas
  dome (puncak ~308), di kiri jalur patroli hiu (tepi kiri ≥852 vs banner
  berakhir x840), tidak menutupi diver/dome/trap/HUD lain. Display saja.

### 1.4 Penyesuaian yang terpaksa — `game/src/loop.js` baris ~215
- Prompt build `[E] BUILD AIR SHELTER!` tadinya di y=168 — TEPAT di tengah
  banner baru (y156–218) dan menumpuk teks banner (terlihat di
  `probe-build.jpg` pertama). Dipindah ke y=232 (banner berakhir 218,
  dome puncak ~308). Hanya posisi tampilan di mode build; y=584 di adegan
  lain TIDAK berubah.

## 2. Playtest penuh (`tools/v15_playtest_verify.py`, port 8913)
Title → build → gather → current → night → VICTORY. **0 console error.**
8/10 cek lolos:
- PASS materials 6 rock / 8 metal / 3 rope
- PASS click row 3 selects repel (sel==2); PASS key 2 selects o2 tank
- PASS o2 tank built (flag, o2 50→80, metal 8→6, rope 3→2)
- PASS repellent built (flag, fish 3→1, metal 6→4)
- PASS key 1 selects shelter; PASS shelter built via BUILD button click
  (3/3, rock/metal/rope spent); transisi ke gather OK
- PASS seaweed 12/12 → current; PASS 3 item current → night
- PASS VICTORY reached (mode victory, O2 33,7%, HP 78%)
- 2 FAIL yang DIKENAL (keterbatasan pengukuran headless, sama seperti
  v13/v14 — jam game headless hampir tidak maju, playSecs hanya naik
  ~0,1–0,3 dtk per puluhan detik wall-clock):
  - `o2 drain check: None/game-s over 0.00 game-s` (tank, harap ~0,154)
  - `repellent check: None m/game-s over 0.00 game-s` (harap ~0,97)
  Keduanya mengembalikan None karena `game_rate` tidak pernah mendapat
  ≥2,0 game-detik dalam timeout 60 dtk wall. BUKAN regresi: flag
  o2Tank/repel ter-set dan efeknya terverifikasi di v12/v13 dengan
  prosedur yang sama; tidak ada kode mekanik yang disentuh v15.

## 3. Identitas 2/3/4 vs baseline v14 (multi-threshold, `tools/v15_multithresh.py`)
Baseline: salinan `screenshots/` v14 di `docs/evidence/v15/1..4-build/gather/current/night.jpg`
(sha cocok dengan commit 7b5e88c). `% piksel berbeda th>8 / >30 / >60`:

| shot | v15 vs v14 | kontrol v13-vs-v13 (laporan v14) | putusan |
|---|---|---|---|
| 1-build | 14,36 / 10,31 / 7,83 | — (memang diubah) | strong-diff hanya di 3 zona tugas: banner (sel x320–800,y180–270), hiu (x960–1120,y0–180), menu (x0–320,y270–450) |
| 2-gather | 4,59* / 0,39 / 0,02 | 3,08 / 0,53 / 0,06 | identik isi |
| 3-current | 4,16 / 1,35 / 0,34 | 4,04 / 1,26 / 0,33 | identik isi |
| 4-night | 4,21 / 0,97 / 0,16 | 4,18 / 1,01 / 0,18 | identik isi |

\* 2-gather: 13,04% th>8 sebelum re-encode; 4,59% sesudah re-encode q80
(lihat §4). th>30/th>60 tidak berubah material.
- Kontrol tambahan: `v14/playtest/2-gather.jpg` vs dossier v14 (kode sama,
  run berbeda): 9,43 / 0,06 / 0,00 — th>8 memang berisik antar run
  (grain film alpha 0,05 + ikan/gelembung/ray acak); yang menentukan
  struktur adalah th>30/th>60, dan semuanya cocok dengan kontrol.
- 2-gather: strong-diff (>60) hanya 173 px, di zona crab+ring
  (sel (1,5),(2,5)) dan seaweed (6,5) — fase pulse ring + gelembung.
  Dilihat langsung: diver pose/posisi sama, HUD sama (72%, 11/12,
  FOOD 23/30), jellyfish sama.
- 3-current: strong-diff di zona diver (sel (3,3),(3,4),(4,3),(4,4)) =
  fase drift diver (SPEED live 3,5 → 3,7 m/s antar run); HUD lain sama
  (64%, 85%, 27/30, 0/3, HUNGER 59%, 9 °C).
- 4-night: strong-diff tersebar kecil, cocok dengan kontrol (fase
  hiu/cone/diver/jellyfish); HUD sama (34%, 78%, DIST 13m).

## 4. Ukuran dossier
- `screenshots/2-gather.jpg` hasil capture 276.186 byte (> cap 262.144) →
  re-encode Pillow quality 80 (preseden v11) → **254.164 byte**.
- Ukuran akhir: 1-build 250.505, 2-gather 254.164, 3-current 256.530,
  4-night 179.855 — semua < 262.144.
- Dossier regenerasi: `rm -rf /output` lalu `node main.ts` exit 0 dan
  MENULIS `/output/dossier.json` (1.332.799 byte).
- Validasi: schema `makefun/dossier/v1`, cover = 0, 4 gambar; sha256 di
  dossier == sha256 base64 ter-decode == sha256 file di `screenshots/`
  untuk keempatnya (1-build 0bf248eb…, 2-gather 59a3e17a…,
  3-current 3c1836cf…, 4-night 8e576472…).

## 5. Lembar juri (`docs/evidence/v15/judge-view-sheet-v15.jpg`, 768×600)
Dilihat sendiri di ukuran itu:
- Banner merah `SHARK PATROLS AT NIGHT / NIGHT IN 9H 13M` langsung kebaca.
- Hiu besar jelas di kanan-atas, horizontal di air terbuka — terbaca
  sebagai ancaman yang sedang patroli, bukan sedang menyerang diver/dome.
- Nama 3 item + cost + tombol `BUILD [E] — READY!` terbaca.
- Prompt `[E] BUILD AIR SHELTER!` terbaca, tidak menumpuk banner.
- Tidak ada teks menumpuk/terpotong di cover; 3 panel kecil di bawah
  terbaca sebagai gather/current/night.

## 6. Kekurangan jujur
1. Baris fx/have menu (13–14 px) di ukuran juri 768 px jadi ~8 px —
   masih ada tapi tidak tajam; info sekunder ini memang dikorbankan demi
   nama item + cost yang besar. Kalau mau lebih tajam, panel menu harus
   dilebarkan (di luar Jalur A).
2. Hiu besar bermulut terbuka + mata menyala: di ukuran juri tetap
   terbaca "mengancam" — itu disengaja — tapi penilai yang ketat bisa
   membacanya sebagai "menyerang" walau posisinya horizontal jauh dari
   diver/dome. Tidak ada cara membedakan tanpa mengubah sprite.
3. Di titik terjauh patroli, celah hiu–kompas hanya ~5 px (ujung ekor
   nyaris menyentuh lingkaran kompas). Kompas depth HUD di atas hiu jadi
   tidak ada yang tertutup, tapi secara visual rapat.
4. Baris cost item 1 (`ROCK ×6 METAL ×4 ROPE ×2`, 17 px) berakhir x305 —
   hanya 9 px dari tepi kotak baris (314). Pas, tapi tidak ada ruang
   untuk teks lebih panjang.
5. Toast panjang sesudah build (mis. `SHARK REPELLENT DEPLOYED! …`)
   masih menumpuk hotbar sebentar (perilaku v14 yang sudah ada, sementara,
   tidak muncul di screenshot dossier karena msgT=0,01).
6. 2 cek laju headless (O2 drain, shark repellent) tetap None — tidak
   bisa diukur di headless; efeknya hanya terbukti lewat flag + v12/v13.
