# MIKHMON Mobile (React Native Expo)

Porting penuh **MIKHMON v3** ke **React Native + Expo + Tailwind CSS (NativeWind) + Reanimated** dengan desain UI modern, animasi halus, transisi mulus, serta pelengkapan fitur yang sebelumnya belum tersedia di versi PHP.

## Fitur Lengkap

- **Autentikasi & Multi-Router**
  - Login admin (default `mikhmon` / `1234`), auto-logout Idle Timeout, pengelola banyak router (`Sessions`), Ping Test & switch router instan.
  - Mendukung 3 mode koneksi: **RouterOS v7+ REST API (HTTP/HTTPS)** langsung dari HP, **RouterOS v6 Binary API (port 8728)** via bridge Node.js bawaan, serta **Mode Demo** interaktif untuk uji coba offline.
- **Dashboard Real-Time**
  - Info RouterBoard, tanggal/waktu sistem, uptime, progress bar CPU/RAM/HDD, statistik Hotspot Aktif & Total User, shortcut Tambah & Generate User, Live Income Report (hari ini & bulan ini), grafik Traffic Monitor SVG real-time, dan Log Hotspot terbaru.
- **Hotspot Management**
  - **Hotspot Users**: Cari, filter profil, filter batch komentar + sisa voucher, filter expired, aktif/nonaktifkan, hapus satuan/per komentar/semua expired, ekspor CSV & MikroTik Script (`.rsc`), cetak massal (Standar / QR / Kecil).
  - **Add User & Batch Generator (1–500)**: Mode `vc` & `up`, panjang 3–8 karakter, prefix, variasi karakter tanpa karakter ambigu (`0,1,l,L,o,O,q,Q`), batas waktu & kuota MB/GB, riwayat terakhir di-generate.
  - **Edit / Detail User**: Uptime, MAC, Bytes In/Out, preservasi format tanggal expired pada komentar, Reset user expired, cetak PDF/Thermal/QR, Quick Printer Bluetooth (Android), Bagikan WhatsApp, salin teks.
  - **User Profiles**: CRUD profil lengkap dengan pembuat otomatis script `on-login` & scheduler `Monitor Profile` (indikator dot hijau/oranye), Address Pool, Parent Queue, Expired Mode (`rem`, `ntf`, `remc`, `ntfc`), harga modal & jual, Lock User MAC.
  - **Hotspot Active**: Auto-refresh, filter server, putuskan koneksi (kick), buka detail user.
  - **Hosts, IP Bindings & Cookies**: Filter Hosts (`A`/`P`), **buat IP Binding langsung dari Host**, tambah/edit/toggle/hapus IP Binding, hapus Cookie.
- **Voucher, Quick Print & Status**
  - **Quick Print 1-Tap**: Paket cetak cepat disimpan di `/system/script` (kompatibel penuh dengan Mikhmon v3) + halaman kelola paket.
  - **Voucher per Profil** & **Cek Status Voucher** (cek tanggal expired, uptime, kuota & MAC).
- **PPP / PPPoE (Fitur Lengkap Tambahan)**
  - **PPP Secrets** (tambah, aktif/nonaktif, hapus), **PPP Profiles** (tambah, hapus), **PPP Active** (pantau & putuskan koneksi).
- **Jaringan & Sistem**
  - **DHCP Leases** (+ **Make Static** & hapus), **Traffic Monitor Full-Screen**, **System Scheduler** (+ tambah, aktif/nonaktif, hapus), **Reboot & Shutdown** dengan konfirmasi keamanan.
- **Laporan & Log**
  - **Selling Report** (filter hari/bulan/tahun/semua, cari prefix/komentar `!!komentar`), **Resume Grafik Penjualan Harian**, ekspor CSV, cetak PDF, hapus data laporan, **User Log**, dan **Hotspot Log**.
- **Kustomisasi Modern**
  - Upload **Logo Voucher** dari galeri HP, **Editor Template HTML Voucher** (Default / Thermal / Small + daftar variabel & preview), **5 Tema Modern** (Obsidian Dark, Midnight Blue, Emerald Cyber, Rose Neon, Clean Light), serta **Bahasa Indonesia & English**.

## Cara Menjalankan di HP

```bash
cd mikhmon-mobile
npm install
npx expo start
```

Scan QR Code menggunakan aplikasi **Expo Go** di Android / iOS, atau tekan `a` (Android Emulator) / `i` (iOS Simulator).

### Koneksi ke MikroTik RouterOS v7.1+ (Langsung dari HP)
1. Buka Winbox → **IP → Services** → aktifkan `www` (port `80`) atau `www-ssl` (port `443`).
2. Hubungkan HP ke jaringan WiFi/VPN yang dapat mengakses IP MikroTik.
3. Di aplikasi buka **Lainnya → Daftar Router → Tambah Router**, pilih mode **RouterOS v7+ REST API**.

### Koneksi ke MikroTik RouterOS v6 (Port API 8728)
Jalankan bridge bawaan (tanpa instalasi dependensi tambahan) di PC/STB/Termux dalam jaringan yang sama:
```bash
node bridge/server.js
```
Lalu pilih mode **RouterOS v6 Binary API (via Bridge)** di pengaturan sesi dan masukkan URL bridge (contoh `http://192.168.88.10:8788`).
