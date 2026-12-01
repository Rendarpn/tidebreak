# TIDEBREAK — BUILD REPORT (builder → koordinator)
Tanggal: 1 Des 2026. Deadline misi: 2 Des 2026 05:00 WIB.
Status: REBUILD v2 SELESAI + TERVERIFIKASI. TIDAK di-submit / publish / mint.

## REBUILD v2 — apa yang berubah dari v1 (1 Des 2026, ~17:00–18:15 WIB)
**Metode baru dipakai harfiah, dari lukisan konsep painterly (ss1-v160..ss4-v161) — BUKAN dari screenshot game** (koreksi Rendi: sumber datar → hasil datar). Bukti sumber: keempat latar + lembar sprite di-generate model gambar dengan screenshot kit sebagai referensi gaya.
- **4 latar bersih** (model gambar, adegan sama persis tanpa karakter/teks/HUD): `game/assets/bg-{day,build,current,night}.jpg` (1280×720, q88) — menggantikan 4 piringan Pillow v1. Painterly, god rays / bulan / canyon / karang sama dengan kit.
- **Lembar sprite di magenta #FF00FF → chroma-key PIL** (`tools/chroma_key.py`): diver 3 pose (swim superman, reach, stand pegang batu), hiu 2 pose (mulut terbuka / setengah), kepiting merah, dome shelter logam + interior emas, fish trap kayu isi 3 ikan, 12 ikon item (seaweed, fish, rock, metal, rope, knife, medkit, trap, flashlight, barrel, bread, hammer). SATU set sprite di semua adegan.
- **Lem visual**: bayangan kontak lembut mengikuti diver, tint per adegan (siang netral / malam biru dingin / arus cyan / build hangat), grain film animasi tipis di atas frame (alpha 0.05), cone senter volumetrik berisi 26 plankton emas (depth di atas hiu, seperti kit), glow bulan malam.
- **HUD ditulis ulang per adegan sesuai kit** (dulu generik): SS1 bar atas 5 panel + MAP mini hidup + quest chip + hotbar ikon; SS2 panel O2 merah besar + chip SHARK NEARBY live + DIST + radar BERPETA + footer v0.9.2; SS3 BUILD MENU lengkap (cost/have/checklist ○/✓, tombol BUILD [E], progress shelter 3 segmen, label pile live, kompas, hotbar bernomor 1–8); SS4 panel O2/HEALTH/DEPTH + CURRENT/SPEED + FOOD COLLECTED + mini-map channel + hotbar + HUNGER/TEMP.
- **Pose diver hidup**: swim / reach saat dekat item / stand di dalam kubah saat dekat shelter; facing persisten per adegan (SS1/SS2 kanan, SS4 kiri superman); hiu ganti mulut terbuka saat dekat.
- **Gameplay TIDAK berubah** (logika v1 dipertahankan): judul → build → gather → current → night → victory; O2/health/hunger/depth/speed/quest chain/AI hiu/trap/hotbar/toast sama.
- **Screenshot dossier kini JPEG** (playtest + make_compare diubah ke `.jpg` q85, 119–194 KB — PNG painterly 1,1–1,4 MB melanggar cap 256 KB). `MAKEFUN_OUTPUT_DIR=/tmp/tb-out node main.ts` → dossier.json OK (exit 0).

## Playtest v2 (Playwright + Chromium 1148, http.server lokal)
- 4x run penuh title → build (rock 6, metal 4, rope 2 → shelter 3/3, O2 75→100) → gather (seaweed 0→12/12) → current (items 0→3/3) → night (sharkDist 13,7m saat masuk) → VICTORY. **0 console error di semua run.**
- Gerakan keyboard asli (WASD), tombol E asli, klik item — semua terverifikasi mengumpulkan.
- Bug yang ditemukan + diperbaiki selama rebuild:
  1. Saya menghapus `crab/shelter/trap.png` BARU saat bersih-bersih file Pillow lama (nama sama) → 3× 404. Di-generate ulang dari lembar mentah.
  2. `drawHUD` memakai `B/C/N` (lokal `buildHUD`) → pageerror "B is not defined". Diganti `T` (refs per-mode).
  3. `pkill -f "http.server 8909"` membunuh shell sendiri (pola cocok dengan command line) — bunuh via PID.
  4. Playtest pertama terganggu restart service (screenshot title semua) — run ulang bersih.
  5. DEPTH tampil -23m/-25m/-37m/-48m (rumus pakai y absolut) → `depthHome` = posisi start adegan, kini -18m/-18m/-42m/-32m sesuai kit.
  6. Label `[E] COLLECT` di semua seaweed bertumpuk → dihapus (prompt `[E] SEAWEED` saat dekat saja); label material build dihapus (prompt pindah ke atas, y168).
  7. SPEED keluar panel current; HEALTH malam menimpa bar; toast menimpa mini-map current; segitiga mini-map terlalu besar — semua dirapikan.
  8. Penyelam idle selalu menghadap kiri (update menimpa `M.flip`) → facing persisten saat idle.
- Catatan headless (sama seperti v1): game-time ~4–25x lebih lambat dari wall-clock; "TIME DIVED 7s" di victory adalah artefak itu, bukan bug game.

## Verifikasi Fox benchmark v2 (self-assessment, jujur)
- Keterbacaan 300px: HUD + quest + chip + hotbar terbaca di semua 4 shot (cek `*-300.png`); compare-300 night: O2 34% merah, -32m, SHARK NEARBY, DIST 13m, radar, hiu — semua terbaca.
- Keluarga visual dengan konsep: latar = lukisan yang sama (redraw model dari kit), sprite satu set, gaya painterly konsisten di keempat adegan. **Perkiraan: 8/10** (naik dari 7/10 v1).
- Yang masih kurang (jujur): (1) hotbar gather: ikon + count kecil, tidak sebesar ×12 kit; (2) cone senter malam masih lebih tipis dari kit (plankton 26 titik vs padat di kit); (3) pose swim horizontal vs kit SS1 diagonal satu kaki terangkat; (4) "TIME DIVED 7s" artefak headless; (5) suara tetap beep sintetis; (6) teks "Fish trap catches +1 fish every 8s." mepet tepi bawah panel build.

## File + repo v2
- Repo: https://github.com/Rendarpn/tidebreak — branch main; commit rebuild v2 (lihat `git log`).
- `game/` 8,5 MB (batas 48 MiB). `screenshots/` tepat 4 file JPG adegan; title + victory di `docs/evidence/`.
- `docs/evidence/`: compare-*-{full,300}.png keempat adegan, montage-gameplay (+300px), 0-title, 5-victory (+300px).
- `tools/`: chroma_key.py (baru), playtest.py + make_compare.py (diubah ke JPEG), probe.py, night_check.py.
- `docs/raw-gen/`: lembar mentah model (latar + sprite sheet) — TIDAK di-commit.
- TIDAK ADA submit/bundle/publish/mint yang dijalankan.

## Yang perlu Rendi putuskan
1. Gas submit entry rebuild v2 ini, atau satu putaran polish lagi (cone senter lebih padat + hotbar gather lebih besar)?
2. (Sama seperti v1) — submit HANYA dengan izin eksplisit.

---
# LAPORAN v1 (arsip, 1 Des 2026 ~17:30 WIB)


## Yang dibangun
Game underwater survival Phaser 3.80.1 (vendored, tanpa network saat runtime),
4 adegan berurutan = 4 momen DAY 3 sesuai screenshot konsep yang dikunci:
1. BUILD 12:34 — kumpul rock x6 / metal x4 / rope x2, bangun Air Shelter 2/3 → 3/3 (+25% O2), fish trap +1 ikan / 8 detik.
2. GATHER 13:24 — seaweed 12/12 (+ kepiting +3 food).
3. CURRENT 15:40 — arus 3.4 kn mendorong ke kanan, kumpul 3 item di arus, speed live.
4. NIGHT 21:47 — hiu biru-abu (RGB 65,90,120, mata oranye menyala) memburu; O2 34% LOW; kabur lewat rute hijau ke SAFE ZONE → layar hasil SURVIVED DAY 3 + statistik.

Sistem yang hidup: O2 (turun terus, lebih cepat saat sprint; 0% = health turun),
health, hunger, food, depth (berubah sesuai kedalaman renang), speed,
quest chain (BUILD → GATHER → RIDE → SURVIVE + chip NEXT), AI hiu
(mengejar, gigitan -6 HP + screen shake + vignette merah, mundur di safe zone),
hotbar 8 slot live, toast tiap pickup, radar YOU vs SHARK, senter malam,
suara sintetis WebAudio (tanpa file audio), kontrol WASD/panah + Shift + E + B + klik.

## Bukti SS2 dulu (langkah 7 metode Paduka)
Adegan malam dibuktikan dulu sebagai adegan uji sebelum 4 adegan dibangun:
screenshot 4-night menunjukkan bulan + berkas cahaya, ubur-ubur menyala,
hiu biru-abu menghadap penyelam dengan mata oranye + gigi, cone senter,
rute kabur hijau putus-putus, SAFE ZONE, radar YOU/SHARK, O2 34% LOW,
chip "SHARK 13M — GET TO SAFETY". Perbandingan berdampingan ada di
docs/evidence/compare-4-night.png (+ versi 300px).

## Metode — kejujuran soal penyimpangan
Perintah: pecah lukisan jadi latar bersih + sprite via rembg. Yang terjadi:
rembg/cut-out dari lukisan TIDAK dipakai — penyelam di tiap lukisan menempel
pada HUD/objek lain dan inpainting akan meninggalkan hantu. Sebagai gantinya:
4 piringan latar DILUKIS ULANG dengan kode (Pillow) dari palet + komposisi
tiap screenshot konsep (tools/gen_assets.py), dan SATU set sprite kanonik
(penyelam navy + tank/fin kuning + masker hitam; hiu biru-abu; kepiting;
seaweed; ikan; rock/metal/rope; shelter; trap; ring) dipakai di semua adegan
— game MERAKIT sprite di atas piringan, kamera terkunci, sesuai semangat
metode. Ini penyimpangan dari langkah 2–3 harfiah; hasilnya tetap satu
keluarga visual dengan konsep (lihat compare-*.png).

## Playtest (Playwright + Chromium 1148, http.server lokal)
- Run final (port 8909): title → build (rock 6, metal 4, rope 2 → shelter 3/3,
  O2 75→100) → gather (seaweed 0→12/12) → current (items 0→3/3, speed 2.6–5.2 m/s)
  → night (sharkDist 13.7m saat masuk, sesuai konsep 12M) → VICTORY.
  0 console error.
- Gigitan hiu diverifikasi terpisah (probe): HP 78 → 72 (-6) saat penyelam
  diteleport ke hiu.
- Gerakan keyboard asli (WASD), tombol E asli, dan klik item semuanya
  terverifikasi mengumpulkan item.
- Bug yang ditemukan + diperbaiki selama playtest:
  1. Tween bobbing-Y pada diver menimpa posisi → E tidak pernah sampai (rock 0).
  2. Transisi terjadwal ganda (collect seaweed ke-10/11/12 masing-masing
     menjadwalkan nextMode) → adegan malam ter-skip ke victory. Perbaiki:
     flag `transitioning` sekali jalan.
  3. Shelter/trap/ikan adegan lama tidak di-destroy → muncul di adegan
     berikutnya. Perbaiki: array `props` + destroy semua panah.
  4. DEPTH tampil 0m (fmt() memotong negatif) + HEALTH bar menimpa teks
     HEALTH + chip NEXT di luar panel. Diperbaiki.
  5. Hiu menghadap ke kanan (flipX terbalik). Diperbaiki — kini menghadap penyelam.
  6. Safe zone radius 70 terlalu kecil (penyelam bisa melompati dalam 1 frame
     di FPS rendah) → radius 120 + seluruh sudut kiri-bawah dihitung aman.
  7. screenshots/ berisi 6 file, dossier menolak (maks 4) → title + victory
     dipindah ke docs/evidence/, screenshots/ kini tepat 4 file adegan.
- Catatan headless: game-time berjalan ~4–25x lebih lambat dari wall-clock
  di Chromium headless (software WebGL, dt di-clamp 100ms). Di Chrome desktop
  normal 60fps, waktu berjalan real-time. "TIME DIVED 7s" di layar victory
  adalah artefak itu, bukan bug game.

## Verifikasi Fox benchmark (self-assessment, jujur)
- Keterbacaan 300px: HUD + quest + chip + hotbar terbaca di semua 4 shot
  (cek *-300.png). Night paling kuat (kontras tinggi, radar + hiu terbaca).
- Keluarga visual dengan konsep: komposisi + palet + HUD cocok; gaya gambar
  lebih datar/vektor daripada lukisan konsep (cat air). Perkiraan: 7/10 —
  lolos ambang minimal, bukan 9/10. Yang paling lemah: piringan build
  (dome shelter masih terbaca seperti bukit cokelat) dan current (dinding
  canyon berupa gumpalan gelap).

## File + repo
- Repo: https://github.com/Rendarpn/tidebreak — 2 commit ter-push:
  `b8496df` (game + screenshots + docs) dan `2703d14` (tools/); branch main;
  53 file. Hanya file proyek game yang di-add, kit pulau + concepts/ TIDAK ikut.
- Struktur: LICENSE, README.md, main.ts, vendor/makefun-game.ts,
  game/index.html, game/src/main.js, game/vendor/phaser.min.js,
  game/assets/ (4 piringan + 13 sprite), screenshots/ (4 shot adegan),
  .makefun/owner.json, docs/evidence/ (compare full+300, montage, title,
  victory), tools/ (gen_assets.py, playtest.py, make_compare.py).
- game/ total 1,4 MB (batas 48 MiB). `MAKEFUN_OUTPUT_DIR=/tmp/tb-out node main.ts`
  → dossier.json OK (exit 0).
- TIDAK ADA submit/bundle/publish/mint yang dijalankan.

## Kekurangan yang tersisa
1. Visual piringan masih gaya vektor datar vs lukisan konsep yang painterly —
   butuh satu putaran polish piringan (tekstur + gradasi) kalau mau naik dari 7/10.
2. Dome shelter di adegan build terbaca seperti bukit; bentuk kubah logamnya
   kurang tegas.
3. Tidak ada musuh/variasi di adegan 1–3 selain hiu di adegan 4 (arus +
   O2 adalah ancamannya).
4. Suara hanya beep sintetis; tidak ada musik.
5. "TIME DIVED" di victory akan terlihat benar (menit) di browser nyata,
   tapi belum terverifikasi di 60fps nyata — hanya di headless lambat.

## Yang perlu Rendi putuskan
1. Gas submit entry ini, atau satu putaran polish visual dulu (piringan +
   dome) sebelum submit? (Submit HANYA dengan izin eksplisit — saya tidak
   submit apa pun.)
2. Apakah penyimpangan metode (piringan dilukis-ulang kode, bukan cut-out
   rembg) bisa diterima, atau harus coba cut-out dulu?
