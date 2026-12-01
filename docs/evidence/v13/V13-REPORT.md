# TIDEBREAK v13 — Polish Report

Scope (Rendi setuju 1 Des 22:13 WIB): tepat dua perubahan di scene BUILD saja.

## Perubahan (game/src/main.js saja)

1. **Siluet hiu latar** (`setupBuild`): sprite `shark-half` yang sudah ada,
   di (1080,185) ukuran 210x108, alpha 0.42, depth 2 (di bawah dome depth 4 /
   diver depth 10). Tween pelan 16 detik yoyo x 985..1080, y 185..200,
   menghadap arah gerak (flip di onYoyo/onRepeat). Murni visual — tanpa AI,
   damage, interaksi, atau collision. Masuk `props` jadi ikut dibersihkan
   saat ganti scene (pola sama seperti bubbles/rings yang sudah ada).
2. **Chip countdown malam** (build HUD + `drawHUD` cabang build): panel
   (1000,60,196,58) di bawah jam, di kanan panel health/food, bersih dari
   kompas (x 1202+). Teks statis — konsisten dengan jam build yang juga
   statis ("12:34 — DAY 3"):
   - baris 1 (12px, #ff9a8a): `SHARK PATROLS AT NIGHT`
   - baris 2 (19px, #ffe27a): `NIGHT IN 9H 13M`
   - 12:34 -> 21:47 = 9 jam 13 menit. Benar.

Tidak disentuh: scene gather/current/night, item/cost/efek build menu,
mekanik gameplay, HUD lain, urutan dossier, sprite diver/hiu malam,
cone senter, bulan.

## Playtest (tools/v13_playtest.py, Chromium 1148, ?debug=1)

- Title -> build -> gather -> current -> night -> VICTORY, 0 console error.
- 8/10 checks PASS — sama persis dengan baseline v12 (8/10).
- 2 FAIL yang sama seperti v12: pengukuran laju per game-second (o2 drain
  dan shark repellent) mengembalikan None karena jam game headless hampir
  tidak maju selama jendela 60 detik dinding (playSecs hanya +0,00).
  BUKAN regresi v13: dari state yang tercatat, drain O2 dengan tank =
  (79,9875 -> 79,6971) / 1,98 game-s = ~0,147/game-s, di dalam rentang
  tank yang diharapkan (~0,154; 0,10..0,20). Mekanik repellent tidak
  disentuh kode v13 (hanya visual build scene) dan sudah lolos di v12.
- Semua build fungsional: material 6/8/3, klik baris + tombol 1/2/3,
  O2 tank (o2 50->80), repellent (fish 3->1), shelter 3/3 via klik BUILD.

## Dossier screenshots

- 1-build.jpg BARU: 247.134 byte (< 262.144), sha256
  791cefe28112bd371809d29681f7a5bfe044f71c4574c25976b3bca01291d1b2
- 3 screenshot lain byte-identical dengan v12 (tidak di-capture ulang):
  - 2-gather.jpg 3fc4a5443ac9ce1c8b69480892d1e1896874cf158ea19e75087de37e6643a066
  - 3-current.jpg be913c79a5196de9fbcb1f985ac1fd04de0b02c6ee80086331b9bdc4218d1902
  - 4-night.jpg bcd24a08aba036353ac580e254b5975b81969ebfe679921b1038450b9b2e386b
- Dossier: /output dihapus dulu, `node main.ts` exit 0, dossier.json
  tertulis + valid (lihat laporan ke parent untuk detail validasi).

## Bukti (docs/evidence/v13/)

- playtest/1-build.jpg (cover baru), 0-title/2-gather/3-current/4-night/5-victory.jpg
- v13-1-build-300.jpg (ukuran juri), v13-zoom-shark.jpg, v13-zoom-chip.jpg
- v13-compare-build.jpg (+ -300.jpg): v12 vs v13 berdampingan
- playtest-run.log

## Kekurangan jujur

1. Sprite `shark-half` bermulut TERBUKA bergigi — di zoom 3x hiunya terlihat
   agresif (mulut menganga + gigi + mata oranye). Di ukuran penuh ia tetap
   terbaca jauh/redup di latar, tapi kesan "hiu sekadar lewat" kurang
   sempurna kalau juri men-zoom. Hanya ada dua sprite hiu (shark-half /
   shark-open, yang kedua mulutnya lebih terbuka lagi), jadi tidak ada
   alternatif mulut-tertutup tanpa menggambar sprite baru.
2. Di 300px, baris 1 chip ("SHARK PATROLS AT NIGHT") tidak terbaca —
   hanya baris 2 ("NIGHT IN 9H 13M") yang samar-terbaca. Hiu di 300px
   terbaca sebagai siluet gelap, detail hilang (wajar di ukuran itu).
3. Hiu berbalik arah di ujung lintasan yoyo sambil flip — gerakannya
   halus (Sine.inOut 16 detik), tapi pembalikan itu terlihat kalau
   diperhatikan lama; bukan masalah di screenshot statis.
