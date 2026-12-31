# Awanesia

Platform bisnis **web hosting & cloud server** untuk UMKM, profesional, dan mahasiswa Indonesia.

- **Landing page**: hero brand, daftar harga (toggle Umum/Mahasiswa dan Bulanan/Tahunan), tombol Login Panel, call center WhatsApp, chat admin.
- **Client area**: daftar/login, order paket + subdomain + kupon, invoice, bayar via **Midtrans Snap** (QRIS, VA, e-wallet) atau manual via WhatsApp, perpanjangan, profil, verifikasi mahasiswa (NIM + email kampus).
- **Control panel ala cPanel**: File Manager (upload, edit, rename, hapus), Database MariaDB, Domain & SSL, Akun FTP (chroot), Backup & restore, Web Terminal.
- **Admin panel**: dashboard pendapatan, pengguna & verifikasi mahasiswa, paket/harga, order, invoice (konfirmasi bayar manual), layanan (suspend/unsuspend/terminate), kupon & diskon.

> Semua operasi server lewat **provisioning adapter** (`app/Services/Provisioning`). Default lokal memakai `FakeDriver` (sandbox). `ServerDriver` mengelola akun Linux, VHost OpenLiteSpeed, file, database MariaDB, dan akun FTP sungguhan; terminal membuka Web Terminal (ttyd), dan backup belum tersambung ke server. Lihat [CLAUDE.md](CLAUDE.md) dan [docs/DEPLOY-SERVER.md](docs/DEPLOY-SERVER.md).

## Stack

| Bagian | Teknologi |
| --- | --- |
| Backend | Laravel 13 (PHP 8.3+) |
| Frontend | Inertia.js v3 + React 19 (JSX) + Tailwind CSS 3 + lucide-react |
| Database | SQLite (default dev) / MySQL / MariaDB |
| Pembayaran | Midtrans Snap (sandbox/production via `.env`) + manual via WhatsApp |

## Menjalankan di lokal

Butuh: PHP 8.3+ (ekstensi `pdo_sqlite`/`pdo_mysql`, `zip`, `mbstring`), Composer 2, Node.js 20+.

```bash
git clone https://github.com/aburizalalhafidzif23g/awanesia.git
cd awanesia
composer setup      # install, .env, key, migrate + seed, npm install, build
composer dev        # server + queue + log + vite sekaligus
```

Buka http://localhost:8000.

Langkah manual (kalau tidak pakai `composer setup`):

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm install
npm run dev          # terminal 1
php artisan serve    # terminal 2
```

### Akun bawaan (seeder)

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `ADMIN_EMAIL` di `.env` (default `admin@awanesia.id`) | `ADMIN_PASSWORD` di `.env` (wajib diganti; produksi menolak password contoh) |
| Pelanggan demo (hanya `APP_ENV=local`) | `demo@awanesia.id` | `demo12345` |

Kupon contoh: `MABA2026` (20% pengguna baru, maks. Rp50rb), `TAHUNAN10K` (Rp10rb untuk tagihan tahunan).

**Ganti password admin sebelum produksi.**

## Konfigurasi `.env`

| Variabel | Fungsi |
| --- | --- |
| `AWANESIA_WHATSAPP` | Nomor WA admin/call center, format `628xxxx` (tanpa `+`). |
| `AWANESIA_SUPPORT_EMAIL` | Email support di footer. |
| `AWANESIA_DOMAIN` | Domain induk subdomain pelanggan (`budi.awanesia.id`). |
| `AWANESIA_STUDENT_EMAIL_SUFFIXES` | Akhiran email kampus yang diterima, dipisah koma (`.ac.id,.edu`). |
| `AWANESIA_PROVISIONING_DRIVER` | Driver server: `fake` (default, simulasi) atau `server` (hosting-server, lihat [docs/DEPLOY-SERVER.md](docs/DEPLOY-SERVER.md)). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Akun admin yang dibuat seeder. |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY` | Key Midtrans. Kosong = tombol bayar online disembunyikan, hanya bayar manual. |
| `MIDTRANS_IS_PRODUCTION` | `false` = sandbox, `true` = production. |
| `MAIL_*` | Untuk email verifikasi kampus. Default `log` (cek `storage/logs/laravel.log`). |

Pakai MySQL/MariaDB: ubah `DB_CONNECTION=mysql` lalu isi `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`.

## Midtrans (sandbox)

1. Daftar di https://dashboard.sandbox.midtrans.com, ambil **Server Key** & **Client Key** (Settings → Access Keys), isi di `.env`.
2. Set **Payment Notification URL** (Settings → Payment) ke `https://domain-kamu/webhooks/midtrans`.
   Untuk lokal, expose dulu dengan tunnel (mis. `ngrok http 8000`).
3. Order paket → buka invoice → **Bayar Online**. Status lunas datang dari webhook (signature SHA512 diverifikasi), lalu layanan otomatis aktif.

Tanpa webhook (lokal), admin bisa menandai lunas di **Admin → Invoice → Tandai Lunas**.

## Harga

Harga per bulan dalam database (`plans`), bisa diubah di Admin → Paket.

| Paket | Umum | Mahasiswa |
| --- | --- | --- |
| Starter (1 GB SSD, 1 website, 2 MariaDB, web terminal) | Rp25.000 | Rp20.000 |
| Bisnis UMKM (5 GB SSD, 3 domain, 5 MariaDB, 3 FTP chroot, CS prioritas) | Rp55.000 | Rp45.000 |
| Slot VPS, Tahap 2.0 (1 core, 1 GB RAM LXD, 15 GB ZFS, root, Docker) | Rp150.000 | Rp120.000 |

Tahunan = harga bulanan × 10 (gratis 2 bulan, `config/awanesia.php`).

## Test

```bash
php artisan test
```

Mencakup harga & kupon, alur daftar → order → bayar → panel aktif, webhook Midtrans, batas paket, file manager (termasuk path traversal), backup/restore, terminal, dan hak akses admin.

## Demo online gratis (Cloudflare Tunnel)

Untuk menunjukkan web lokal ke orang lain tanpa hosting berbayar:

1. Build aset dan matikan `npm run dev` (hapus `public/hot` kalau ada): `npm run build`
2. Jalankan server: `php artisan serve`
3. Di terminal lain: `cloudflared tunnel --url http://localhost:8000`
4. Bagikan URL `https://xxxx.trycloudflare.com` yang muncul. Link aktif selama laptop & kedua terminal menyala.

Install `cloudflared` di Windows: `winget install --id Cloudflare.cloudflared`.

## Deploy singkat

Untuk hosting-server (LXD + OpenLiteSpeed), ikuti [docs/DEPLOY-SERVER.md](docs/DEPLOY-SERVER.md).

```bash
composer install --no-dev --optimize-autoloader
npm ci && npm run build
php artisan migrate --force --seed
php artisan config:cache route:cache view:cache
```

Pastikan `APP_ENV=production`, `APP_DEBUG=false`, HTTPS aktif, dan worker queue berjalan (`php artisan queue:work`).
