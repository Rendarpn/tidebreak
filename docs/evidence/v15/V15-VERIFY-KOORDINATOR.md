# TIDEBREAK v15 — Verifikasi Koordinator (independen, bukan laporan builder)

Branch `v15-cover`, commit builder `6579eea` + commit ini (verifikasi koordinator).
Basis: `v14-refactor` 7b5e88c. Main TIDAK disentuh (24a3414). TIDAK ada
submit/publish/mint. Selesai 2 Des ~00:10 WIB — jauh sebelum deadline 05:00 WIB.

## 1. Perubahan kode — SAYA BACA SENDIRI DIFF-nya (7b5e88c..6579eea)
Hanya 4 file source berubah, semua di adegan build:
- `game/src/build.js`: hiu `shark-half` (1080,185) 210x108 alpha 0.42 →
  (1050,200) 315x162 alpha 0.6, depth tetap 2; tween x 985→1010, y 200→214.
  Visual saja, patroli horizontal, tanpa AI/damage/collision.
- `game/src/hud.js`: chip kecil v13 diganti banner merah panel (340,156,500,62)
  fill 0xc81e1e; teks `SHARK PATROLS AT NIGHT` 24px + `NIGHT IN 9H 13M` 20px.
  Judul `BUILD MENU` 26→30px; nama item 19→21px; cost 15→17px (prefix `Cost:`
  dihapus); fx 13→14px; have tetap 13px. BUILD_ROWS/panel/zona klik TIDAK berubah.
- `game/src/crafting.js`: HANYA string tampilan fx dipendekkan
  (`Air pocket: +25% O2 inside`, `O2 +30%, drain 30% slower`,
  `Shark 40% slower at night`); cost/efek/mekanik TIDAK berubah. `haveStr`
  join 3 spasi → 1 spasi (tampilan saja).
- `game/src/loop.js`: prompt build y 168→232 (mode build saja) supaya tidak
  menumpuk banner baru (y156–218). Teks prompt dibangun dinamis
  (`'[E] BUILD ' + name + '!'`), bukan string literal — itu sebabnya grep
  literal tidak menemukannya; diff mengonfirmasi perubahannya.
`node --check` keempat file lolos.

## 2. Screenshot — SAYA LIHAT SENDIRI (full-size)
- **1-build (cover baru):** banner merah besar terbaca jelas, tidak menumpuk
  panel O2/health/clock/menu; hiu BESAR di kanan-atas, horizontal, mulut
  terbuka + mata menyala — terbaca sebagai ancaman yang patroli, bukan
  menyerang (jauh dari diver/dome, di air terbuka); menu 3 item terbaca
  (nama + cost + fx + have + tombol `BUILD [E] — READY!`); prompt
  `[E] BUILD AIR SHELTER!` di bawah banner, tidak menumpuk; diver, dome,
  trap + 3 fish, hotbar semua terlihat; tidak ada teks menumpuk/terpotong/
  overflow. Label tumpukan material (`ROCK ×6 ✓` / `METAL ×8` / `ROPE ×3 ✓`)
  tepat di atas hotbar — sama seperti v14, bukan masalah baru.
- **2-gather / 3-current / 4-night:** isi IDENTIK dengan v14 (saya lihat
  sendiri): gather 72%, 11/12, FOOD 23/30, crab + ring; current 64%, 85%,
  27/30, 0/3 (SPEED live 3,7 vs 3,5 di v14 — nilai live, bukan perubahan
  isi); night 34% LOW, 78%, DIST 13m, cone + hiu menganga + mata menyala.

## 3. Pixel-diff — SAYA JALANKAN SENDIRI (tools/v15_multithresh.py)
v15 screenshots/ vs baseline v14 (docs/evidence/v15/):
- 1-build: 14,36 / 10,31 / 7,83 (>8/>30/>60) — memang diubah; strong-diff
  hanya di 3 zona tugas (banner, hiu, menu).
- 2-gather: 4,59 / 0,39 / 0,02 — sama dengan kontrol v13-vs-v13 (3,08/0,53/0,06).
- 3-current: 4,16 / 1,35 / 0,34 — sama dengan kontrol (4,04/1,26/0,33).
- 4-night: 4,21 / 0,97 / 0,16 — sama dengan kontrol (4,18/1,01/0,18).
Angka persis sama dengan laporan builder (saya hitung ulang sendiri).

## 4. Lembar juri — SAYA LIHAT SENDIRI + BANGUN ULANG SENDIRI
- Lembar builder (docs/evidence/v15/judge-view-sheet-v15.jpg, 768x600):
  saya lihat sendiri — banner langsung kebaca, hiu besar jelas sebagai
  ancaman, nama 3 item + cost + tombol BUILD terbaca, prompt tidak menumpuk
  banner, tidak ada teks menumpuk/terpotong.
- Saya bangun ulang lembar dari screenshots/ saat ini (layout sama: cover
  768x432 di atas, 3 sel 256x144 di bawah): isinya SAMA dengan lembar builder.
  Sha berbeda hanya karena pilihan encoding (builder: resize langsung, tanpa
  gap, bg (10,15,30); saya: thumbnail + gap 8px, bg (18,22,28)) — bukan
  karena gambar sumber berbeda.
- Di ukuran juri: fx/have menu (~8px) ada tapi tidak tajam — dikorbankan demi
  nama + cost besar (catatan builder, saya setuju).

## 5. Playtest — laporan builder + bukti yang saya lihat sendiri
Builder: title → build → gather → current → night → VICTORY, 0 console
error, 8/10 cek lolos (materials, klik baris, key 1/2/3, O2 tank 50→80,
repellent, shelter via tombol BUILD, seaweed 12/12, 3 item current, VICTORY).
2 FAIL yang dikenal (keterbatasan headless, sama seperti v13/v14): cek laju
O2 drain dan repellent mengembalikan None (jam game headless hampir tidak
maju) — bukan regresi; tidak ada kode mekanik yang disentuh v15.
Saya lihat sendiri screenshot victory (docs/evidence/v15/playtest/5-victory.jpg):
`SURVIVED DAY 3`, SEAWEED 12/12, FISH 1, CRAB 1, SHELTER 3/3, FOOD 30/30,
OXYGEN LEFT 34%, HEALTH 78%. `TIME DIVED 10s` adalah artefak jam headless,
bukan bug game.

## 6. Dossier — SAYA REGENERASI SENDIRI
`rm -rf /output` → `node main.ts` exit 0 dan MENULIS `/output/dossier.json`
(1.332.799 byte). Schema makefun/dossier/v1, cover 0, sha256 keempat gambar
cocok dengan file di disk: 1-build 250.505, 2-gather 254.164, 3-current
256.530, 4-night 179.855 — semua < 262.144.

## 7. Kit check — BELUM BISA (jujur)
Butuh transcripts bundle yang baru dibuat saat submit. Tetap tugas saat
bundling. Pengganti yang terverifikasi: diff kode + node --check + playtest +
pixel-diff + kontrol + dossier valid + lembar juri dilihat sendiri.

## Kekurangan jujur
1. Baris fx/have menu (13–14px) jadi ~8px di ukuran juri — ada tapi tidak
   tajam; dikorbankan demi nama + cost besar. Perbaikan butuh panel dilebarkan
   (di luar Jalur A).
2. Hiu bermulut terbuka + mata menyala tetap terbaca "mengancam" — disengaja —
   tapi penilai ketat bisa membacanya "menyerang" walau posisi/orientasinya
   patroli horizontal jauh dari diver/dome. Banner `PATROLS AT NIGHT`
   memperkuat konteks patroli.
3. Celah hiu–kompas di titik terjauh patroli hanya ~5px (ujung ekor nyaris
   menyentuh lingkaran kompas; kompas depth HUD di atas hiu jadi tidak ada
   yang tertutup).
4. Cost item 1 berakhir x305 — hanya 9px dari tepi kotak baris.
5. Toast panjang sesudah build masih menumpuk hotbar sebentar (perilaku v14,
   sementara, tidak ada di screenshot dossier).
6. 2-gather (254.164) dan 3-current (256.530) mepet cap (sisa ~8 KB / ~5,6 KB).
   2-gather di-re-encode Pillow q80 dari 276.186 (preseden v11).
7. 2 cek laju headless tetap None — efek hanya terbukti lewat flag + v12/v13.
8. Kit check belum jalan (butuh bundle).

## Vonis koordinator: v15 DITERIMA
Cover punch-up Jalur A terbukti: banner + hiu besar + menu lebih besar,
perilaku game tidak berubah, screenshot 2/3/4 identik isi dengan v14,
dossier valid. Siap diajukan ke Rendi untuk dipilih vs v13/v14.
JANGAN merge ke main tanpa kata Rendi.
