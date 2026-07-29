# StrukMewah — Backend + Integrasi Pembayaran

Backend Node.js + MySQL + Tripay (QRIS) untuk menghubungkan `index.html` (landing page + pendaftaran + admin panel) dan `dashboard.html` (dashboard kasir user) yang sudah Anda buat. **Desain visual kedua halaman tidak diubah sama sekali** — hanya bagian JavaScript-nya yang disambungkan ke server & database sungguhan.

---

## 1. Yang Sudah Dikerjakan

- ✅ Registrasi user baru (Email, No HP, Nama Pemilik, Nama Toko, Alamat, Username, Password) tersimpan ke **MySQL**.
- ✅ Metode pembayaran selain **QRIS** (BNI, DANA, GOPAY) sudah **dihapus** dari step pembayaran.
- ✅ Pembayaran QRIS diproses lewat **Tripay** (Closed Payment API, channel QRIS2), gambar QR langsung disediakan oleh Tripay dan ditampilkan di kotak QR yang sudah ada di desain, harga selalu otomatis sesuai paket langganan yang dipilih, status dicek otomatis (polling + webhook).
- ✅ Halaman **Cek Langganan** (menu baru di navbar): siapa saja bisa cek status paket & sisa hari aktif tokonya sendiri dengan memasukkan Username + Email, tanpa perlu login.
- ✅ Tampilan kuantitas produk di dashboard diperbaiki menjadi format "1x", "2x", dst (sebelumnya hanya angka polos tanpa satuan).
- ✅ Setelah pembayaran sukses, user **otomatis login** dan diarahkan ke `dashboard.html`.
- ✅ Login modal di `index.html` kini melayani **dua peran**: login user toko (ke dashboard) dan login admin (ke panel admin) — memakai form yang sama seperti desain awal.
- ✅ Panel admin (Beranda/History, Cek Pelanggan, Status) menampilkan data **asli dari database**, bukan lagi data dummy.
- ✅ Paket **Basic**: tidak ada upload logo toko & QR testimoni.
  Paket **Professional**: ada upload logo toko & QR testimoni, otomatis tersimpan dan tampil di struk.
- ✅ Produk (gambar + harga) yang ditambahkan di dashboard **otomatis tersimpan ke database**, terikat ke akun masing-masing user, dan tetap ada saat login kembali. Berlaku untuk **semua paket** (Basic & Professional).
- ✅ Statistik dashboard (Omzet, Cash, QRIS, Struk Terbit) dan grafik Analisis diambil dari database (menggantikan localStorage).
- ✅ Menu **Cara Kerja**, **Harga Paket**, **Ulasan Toko**, dan **Cek Langganan** di navbar sekarang membuka **halaman tersendiri** (bukan sekadar scroll), dengan desain modern dan animasi *stagger* (muncul baris demi baris) setiap kali dibuka. Navbar tetap tampil di semua halaman.
- ✅ Dashboard user kini menyapa dengan **"Selamat Datang, (Nama Pemilik) — (Nama Toko)"** di bagian atas menu Dashboard, otomatis sesuai data akun yang sedang login.

---

## 2. Struktur Folder

```
strukmewah-app/
├── server.js                 # Entry point utama
├── package.json
├── .env.example               # Salin jadi .env dan isi
├── config/
│   ├── db.js                  # Koneksi MySQL
│   └── tripay.js                 # Koneksi Tripay Closed Payment API (signature HMAC)
├── middleware/
│   ├── auth.js                # Cek JWT (user & admin)
│   └── upload.js               # Multer (upload gambar)
├── routes/
│   ├── authRoutes.js          # /api/auth/register, /api/auth/login
│   ├── paymentRoutes.js       # /api/payment/* (QRIS Tripay)
│   ├── productRoutes.js       # /api/products (katalog produk)
│   ├── dashboardRoutes.js     # /api/me, /api/sales (dashboard user)
│   ├── reviewRoutes.js        # /api/reviews (ulasan toko)
│   └── adminRoutes.js         # /api/admin/* (panel admin)
├── scripts/
│   ├── change-admin-password.js
│   └── seed-demo-users.js     # Membuat akun demo Basic & Professional siap pakai
├── sql/
│   └── schema.sql             # Struktur database, import ini duluan
└── public/
    ├── index.html              # Landing + pendaftaran + admin (desain asli)
    ├── dashboard.html          # Dashboard user (desain asli)
    └── uploads/                # Tempat gambar produk/logo/QR tersimpan
```

---

## 3. Instalasi di VPS

### a. Persiapan
- VPS dengan **Node.js 18+** dan **MySQL 8** (atau MariaDB) terpasang.
- Akun **Tripay** (daftar di https://tripay.co.id, mode Sandbox di https://tripay.co.id/simulator), ambil **API Key**, **Private Key**, dan **Kode Merchant** di menu *Merchant > Pengaturan Merchant*.
- **PENTING:** pastikan channel **QRIS2** (QRIS standar semua bank/e-wallet, bukan "QRIS" yang khusus ShopeePay) sudah **aktif** di akun Tripay Anda — cek di menu *Channel Pembayaran*.

### b. Setup Database
```bash
mysql -u root -p < sql/schema.sql
```
Ini akan membuat database `strukmewah` beserta seluruh tabelnya.

### c. Install & Konfigurasi
```bash
cd strukmewah-app
npm install
cp .env.example .env
nano .env      # isi DB_PASSWORD, JWT_SECRET, TRIPAY_API_KEY, TRIPAY_PRIVATE_KEY, TRIPAY_MERCHANT_CODE, APP_URL
```

`JWT_SECRET` **wajib diisi** string acak & panjang (misal hasil dari `openssl rand -hex 32`).

### d. Jalankan
```bash
npm start
```
Server berjalan di `http://localhost:3000` (atau sesuai `PORT` di `.env`).
Untuk produksi, gunakan process manager seperti **PM2** agar server tetap hidup:
```bash
npm install -g pm2
pm2 start server.js --name strukmewah
pm2 save
```
Lalu pasang **reverse proxy Nginx** + SSL (Let's Encrypt/Certbot) agar bisa diakses lewat domain HTTPS Anda — webhook Tripay **mewajibkan URL HTTPS** di mode production.

### e. Konfigurasi Webhook Tripay
Di dashboard Tripay → **Merchant → Pengaturan Merchant → URL Callback**, isi:
```
https://domainanda.com/api/payment/notification
```
Tripay memverifikasi keaslian notifikasi lewat header `X-Callback-Signature` yang dihitung dari **Private Key** Anda (sudah otomatis ditangani server ini, tidak perlu setting token tambahan seperti provider lain — cukup pastikan `TRIPAY_PRIVATE_KEY` di `.env` sudah benar).

Ini penting agar status pembayaran QRIS ter-update otomatis meski user menutup browser.

### f. Login Admin Pertama Kali
- Saat pertama kali `npm start` dijalankan, akun admin default otomatis dibuat:
  **username:** `admin` — **password:** `admin1234`
- **Segera ganti password** lewat perintah:
  ```bash
  node scripts/change-admin-password.js admin password-baru-anda
  ```

### g. Akun Demo Basic & Professional (untuk testing cepat tanpa bayar QRIS)
Untuk mencoba langsung fitur dashboard (termasuk perbedaan fitur Basic vs Professional) tanpa perlu mendaftar + bayar QRIS berulang kali, jalankan:
```bash
node scripts/seed-demo-users.js
```
Script ini akan membuat (atau memperbarui, kalau sudah pernah dijalankan) 2 akun yang **langsung aktif** selama 30 hari dan tersimpan di database:

| Paket | Username | Password |
|---|---|---|
| Basic | `Mahendra` | `mahendra123` |
| Professional | `putra` | `masaji_1212` |

Login lewat halaman utama (`index.html`) → tombol **Masuk Akun** → langsung masuk ke dashboard sesuai paketnya masing-masing. Akun `putra` (Professional) bisa dipakai untuk mencoba fitur upload logo & QR testimoni, sedangkan `Mahendra` (Basic) untuk memastikan fitur itu memang tersembunyi di paket Basic.

Kedua akun ini juga otomatis tercatat lengkap di **Admin Panel** — muncul di tab History (status **Success**), tab Cek Pelanggan, dan tab Status (sisa hari aktif), lengkap dengan ID Transaksi & metode bayar (dibuatkan riwayat pembayaran "settlement" otomatis, jadi tampilannya sama persis seperti pelanggan yang benar-benar sudah bayar QRIS).

Aman dijalankan berulang kali kapan saja — kalau username sudah ada, datanya diperbarui (bukan dobel), dan masa aktifnya di-reset lagi 30 hari ke depan dari saat dijalankan.

### h. Cara Uji Coba Pembayaran QRIS Tanpa Uang Sungguhan
Tripay Sandbox punya tombol **"Simulasikan Pembayaran"** langsung di halaman checkout/detail transaksi (login ke akun Sandbox Tripay Anda), jadi bisa dipakai untuk uji coba langsung tanpa perlu domain publik. Sebagai alternatif kalau ingin lebih cepat lewat terminal, saya sediakan juga endpoint bantuan berikut:

```bash
curl -X POST http://localhost:3000/api/payment/simulate-paid/STRUK-1-1234567890
```
(ganti `STRUK-1-1234567890` dengan Order ID Anda sendiri — terlihat di bawah kode QR saat proses daftar & bayar)

Endpoint ini **otomatis nonaktif** kalau `TRIPAY_IS_PRODUCTION=true` di `.env`, jadi aman — tidak bisa disalahgunakan setelah live.

---

## 4. Alur Kerja Singkat

1. User buka `index.html` → pilih paket → isi form data diri → data disimpan (`status: pending`) ke MySQL.
2. User klik QRIS → server membuat transaksi ke Tripay → QR code dibuat otomatis, tampil di kotak QR desain asli.
3. Sistem mengecek status setiap 3 detik (dan juga menerima webhook dari Tripay).
4. Begitu pembayaran **settlement**, akun user diaktifkan (`status: active`, masa aktif 30 hari), lalu user otomatis login dan diarahkan ke `dashboard.html`.
5. Login berikutnya bisa lewat modal "Masuk" di `index.html` menggunakan Username & Password yang didaftarkan.
6. Di dashboard, produk yang ditambahkan otomatis tersimpan ke database milik user tersebut. Fitur logo & QR testimoni hanya muncul untuk paket Professional.
7. Setiap transaksi kasir (`CETAK STRUK`) dicatat ke database dan langsung memperbarui kartu ringkasan & grafik.

---

## 5. Catatan & Asumsi Teknis

Karena beberapa hal tidak dijelaskan secara eksplisit, berikut asumsi yang saya ambil (silakan minta saya sesuaikan jika kurang pas):

- **Produk = katalog permanen.** Klik "TAMBAH" menyimpan produk ke database dan langsung memasukkannya ke keranjang transaksi saat ini (qty 1). Saat struk dicetak, produk **tidak dihapus** dari tampilan — hanya kuantitasnya kembali ke 0, karena stok/katalog memang dirancang dipakai berulang-ulang untuk transaksi berikutnya. Sebelumnya (versi asli) seluruh grid akan kosong setelah cetak struk dan harus input ulang setiap kali — ini sudah diperbaiki agar sesuai permintaan "otomatis tersimpan".
- **Indikator jumlah (qty)** kecil ditambahkan di antara tombol `-`/`+` pada kartu produk, supaya kasir tahu berapa banyak yang akan terjual — sebelumnya tidak ada karena produk selalu langsung qty 1 begitu ditambahkan.
- **Tombol "Keluar"** ditambahkan di sidebar dashboard (memakai gaya tombol yang sama seperti menu lain) karena user perlu cara untuk logout — tidak ada di desain asli.
- **Login admin & login user toko** memakai satu form modal yang sama (sesuai desain asli), sistem otomatis mendeteksi jenis akun.
- Nama toko, alamat & telepon di kop struk sekarang **otomatis mengikuti data toko yang login** (sebelumnya teks statis "HOLLAND BAKERY PENGGILINGAN").
- Total Revenue di panel admin sekarang menjumlahkan hanya pelanggan **berstatus aktif/berhasil bayar** (sebelumnya menjumlahkan semua percobaan pendaftaran termasuk yang gagal/batal — tampak seperti bug pada versi asli).
- **Pendaftaran belum bayar otomatis terhapus setelah 24 jam.** Server mengecek setiap 15 menit sekali (dan sekali saat baru dinyalakan): kalau ada user berstatus `pending` (mengisi form tapi tidak pernah menyelesaikan pembayaran QRIS) dan sudah lewat 24 jam sejak mendaftar, datanya **dihapus permanen** dari database — sehingga otomatis hilang dari tabel History/Cek Pelanggan di Admin Panel tanpa perlu dihapus manual. Data pembayaran terkait (kalau ada) ikut terhapus otomatis. Catatan: penghapusan ini **permanen**, kalau butuh menyimpan histori percobaan gagal untuk keperluan lain, beri tahu saya agar diubah jadi "disembunyikan" saja (bukan dihapus).
- **Perbaikan: status "Batalkan Pendaftaran" sekarang selalu tercatat benar di Admin Panel.** Sebelumnya, kalau user klik "Batalkan Pendaftaran" **sebelum** sempat klik tombol QRIS (belum ada transaksi dibuat), status di database tertahan selamanya di `Pending` alih-alih `Canceled`. Sekarang, pembatalan di titik manapun (baik sebelum maupun sesudah QRIS dibuat) langsung mengubah status jadi `Canceled` di Admin Panel.
  - Sebelum ada satupun ulasan masuk, section ini menampilkan pesan "Belum ada ulasan (0)" — bukan lagi 2 contoh ulasan palsu seperti versi asli.
  - Setiap kali user (pemilik toko) **mencetak/download struk** di dashboard, akan muncul popup "Berikan Ulasan" (bintang 1–5 + komentar).
  - Klik **"Nanti Saja"** atau tombol **X** menutup popup tanpa mengirim apapun — popup akan muncul lagi di kesempatan cetak struk berikutnya.
  - Klik **"Kirim Ulasan"** menyimpan ulasan ke database, otomatis langsung tampil di landing page (section Ulasan Toko), dan popup **tidak akan muncul lagi untuk user tersebut selamanya** (satu user = satu ulasan, sesuai permintaan).
  - Kalau database Anda **sudah pernah dibuat sebelum fitur ini ditambahkan**, jalankan migrasi tambahan supaya tidak perlu hapus data lama:
    ```bash
    mysql -u root -p strukmewah < sql/migration_reviews.sql
    ```
    (Kalau baru install dari nol, lewati langkah ini — cukup `sql/schema.sql` saja, sudah termasuk di dalamnya.)
- **Status Online/Offline pelanggan (tab "Cek Pelanggan" di Admin Panel):**
  - Selama dashboard user (`dashboard.html`) terbuka di browser, halaman itu otomatis mengirim "sinyal aktif" (heartbeat) ke server tiap 20 detik.
  - Admin Panel menganggap user **Online** kalau sinyal terakhirnya masih dalam 45 detik terakhir; kalau lebih lama (tab ditutup / koneksi mati / komputer off), otomatis berubah jadi **Offline**.
  - Saat user klik tombol **Keluar**, statusnya langsung ditandai Offline seketika (tidak perlu menunggu timeout).
  - Tabel di Admin Panel **auto-refresh setiap 15 detik** selagi Admin Panel terbuka, jadi status online/offline terlihat berubah secara live tanpa perlu reload manual.
  - Kalau database Anda **sudah pernah dibuat sebelum fitur ini ditambahkan**, jalankan migrasi tambahan:
    ```bash
    mysql -u root -p strukmewah < sql/migration_online_status.sql
    ```

---

## 6. Sebelum Live (Checklist Produksi)

- [ ] Ganti `TRIPAY_IS_PRODUCTION=true` + isi **API Key, Private Key, dan Kode Merchant Production** (bukan Sandbox).
- [ ] Ganti password admin default.
- [ ] Pastikan `.env` **tidak ter-commit ke Git** dan `JWT_SECRET` benar-benar rahasia.
- [ ] Aktifkan HTTPS (wajib untuk webhook Tripay & keamanan data login).
- [ ] Backup database MySQL secara berkala.
- [ ] Sesuaikan folder `public/uploads` agar punya cukup storage & backup (gambar produk/logo/QR tersimpan sebagai file di server ini).

---

Jika ada bagian yang ingin diubah (misalnya tampilan tambahan "Keluar", cara reset produk, atau alur Basic/Professional), beri tahu saya — saya bisa sesuaikan tanpa mengubah desain visual yang sudah Anda buat.
