# LURA Baru

Perombakan LURA: tampilan baru, kode tampilan yang rapi (tanpa build, modul ES), dan server yang tidak lagi bergantung pada komputer.
Repo ini terpisah dari repo lama, dan aplikasinya terpasang berdampingan dengan LURA lama.

## Yang berbeda dari LURA lama

| | LURA lama | LURA Baru |
|---|---|---|
| Nama paket Android | `com.lura.musik` | `com.lura.baru` |
| Tautan balik login | `com.lura.musik://auth` | `lura2://auth` |
| Nama APK | `LURA.apk` | `LURA-Baru.apk` |
| Audio di web | diteruskan ke PC lewat Tailscale | tidak ada rute PC; web memakai pemutar YouTube |
| Audio di APK | plugin di HP | plugin di HP (sama) |

## Langkah pasang

1. **Repo GitHub baru**, misalnya `lura-baru`, lalu unggah isi folder ini.
2. **Proyek Vercel baru** dari repo itu. Isi variabel lingkungan (Settings, Environment Variables, centang Production):
   - `DATABASE_URL` : basis data Postgres **baru** (Neon atau Vercel Postgres). Jangan pakai yang lama dulu.
   - `LURA_SECRET` : kata acak panjang (opsional, kalau kosong diturunkan dari `DATABASE_URL`).
   - `LURA_GOOGLE_ID` dan `LURA_GOOGLE_SECRET` : dari Google Cloud (boleh klien OAuth yang sama dengan LURA lama).
   - `LURA_BASE_URL` : alamat proyek baru, misalnya `https://lura-baru.vercel.app`.
3. **Google Cloud, Credentials, klien OAuth**: tambahkan alamat callback baru
   `https://ALAMAT-BARU.vercel.app/api/auth/callback/google` (alamat lama jangan dihapus).
4. **APK**: di GitHub, Settings, Secrets and variables, Actions, tab Variables, buat variabel `LURA_URL` berisi alamat Vercel baru.
   Lalu Actions, Build APK LURA Baru, Run workflow. Hasilnya di Releases, berkas `LURA-Baru.apk`.

## Yang sudah ada (tahap fondasi)

- Tiga gaya tampilan (kaca gelap, warna sampul, minimal terang), diganti di Pengaturan.
- Beranda, Cari, Pustaka (favorit dan playlist di perangkat), Pengaturan, halaman album, playlist, dan artis.
- Pemutar penuh dengan lirik bergaya besar, antrean, pemilih sumber lirik, dan mini player.
- Mesin pemutar: plugin ekstraktor di APK, lalu server (kalau `LURA_SERVER_AUDIO=1`), lalu pemutar YouTube.
- Utamakan versi official, sesi media (kartu notifikasi), login Google (di APK lewat Chrome lalu kembali ke aplikasi).

## Belum ada

- Sinkron favorit dan playlist ke akun di server (sekarang tersimpan di perangkat).
- Impor dari LURA lama, impor Spotify atau CSV, terjemahan lirik, geser waktu lirik.
- Fitur baru (timer tidur, ekualiser, dan lain-lain).

## Struktur

```
app.py                  server (Flask) : akun, pencarian, lirik, rekomendasi
public/                 tampilan, tanpa langkah build
  css/tokens.css        warna, jarak, tiga gaya
  css/app.css           komponen
  js/main.js            titik masuk
  js/player.js          antrean dan mesin pemutar
  js/full.js            pemutar penuh, lirik, antrean
  js/views/             beranda, cari, pustaka, pengaturan, detail
android-app/            pembungkus Capacitor dan plugin ekstraktor
.github/workflows/      build APK
```

Mengganti identitas aplikasi: `appId` di `android-app/capacitor.config.json`, skema `lura2` di `app.py`, `public/js/platform.js`, dan langkah "Tautan balik login Google" di workflow.
