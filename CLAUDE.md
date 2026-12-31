# CLAUDE.md — Panduan kerja di repo Awanesia

Awanesia adalah aplikasi bisnis hosting: landing page, client area, control panel ala cPanel, admin panel, dan pembayaran Midtrans. Pemilik proyek berbahasa Indonesia: **teks UI, pesan error, dan komentar kode memakai Bahasa Indonesia**; nama kelas/variabel tetap bahasa Inggris.

## Perintah penting

```bash
composer dev                 # serve + queue + pail + vite
php artisan test             # semua test (sqlite in-memory)
php artisan test --filter=PricingTest
npm run build                # build aset produksi
npm run lint                 # oxlint untuk resources/js
php artisan migrate:fresh --seed   # reset DB lokal (seed admin, paket, kupon, akun demo)
```

## Arsitektur

```
Laravel 13 (controller → service) ──Inertia v3──▶ React 19 JSX pages (Tailwind 3)
```

- **Tidak ada API terpisah.** Controller me-render halaman Inertia (`Inertia::render('Folder/Page')` ↔ `resources/js/Pages/Folder/Page.jsx`). Aksi form pakai `useForm`/`router` Inertia lalu `redirect()->back()->with('success'|'error', ...)`; toast muncul otomatis lewat `<Flash />`.
- Endpoint JSON hanya untuk interaksi tanpa reload: `POST /client/order/quote`, `POST /client/invoices/{id}/pay` (Snap token), `GET /panel/{s}/files/read`, `POST /panel/{s}/terminal`. Frontend memanggilnya via `resources/js/lib/http.js` (otomatis kirim `X-XSRF-TOKEN`).
- Prop global (`HandleInertiaRequests::share`): `app` (brand, whatsapp, domain, yearlyFreeMonths), `auth.user`, `flash`.

### Domain & alur bisnis

| Model | Catatan |
| --- | --- |
| `User` | `role` = customer/admin; `student_status` = none/pending/approved/rejected. Harga mahasiswa hanya jika `approved`. |
| `Plan` | Harga **per bulan** (`price_monthly`, `price_monthly_student`) dalam Rupiah integer. `limits` (json) dipakai panel: `disk_mb`, `domains`, `databases`, `ftp_accounts`, `terminal`, `root`… (`-1` = unlimited). `specs`/`features` untuk kartu harga. |
| `Coupon` | percent/fixed, `max_discount`, `min_amount`, `starts_at`/`ends_at`, `max_uses` + `used_count`, `max_uses_per_user`, `plan_ids` (null = semua), `billing_cycle`, `new_users_only`. |
| `Order` → `Invoice` | Order menyimpan rincian harga (base, student/cycle/coupon discount, total). Invoice = yang dibayar. `type` = new/renew. |
| `Service` | Akun hosting: `domain`, `username`, `password` (encrypted), `status` pending/active/suspended/terminated, `driver`, `expires_at`. |

Alur: `OrderController@store` → `BillingService::createOrder` (pakai `PricingService::quote`) → invoice unpaid → dibayar via webhook Midtrans **atau** admin "Tandai Lunas" → `BillingService::markInvoicePaid` (idempotent, lock row) → buat/perpanjang `Service` + catat redemption kupon → `provision()` memanggil driver.

**Aturan:** semua hitungan harga lewat `PricingService` (jangan hitung di controller/frontend). Tahunan = bulanan × (12 − `config('awanesia.yearly_free_months')`).

### Provisioning adapter

- Kontrak: `app/Services/Provisioning/ProvisioningDriver.php` (akun, file, database, domain/SSL, FTP, backup, terminal).
- `ProvisioningManager` memilih driver per layanan (`services.driver`, default `AWANESIA_PROVISIONING_DRIVER`), terdaftar di `config/awanesia.php` → `provisioning.drivers`.
- `Drivers/FakeDriver`: sandbox nyata di `storage/app/private/hosting/{username}/home` + `state.json`; backup = zip sungguhan; terminal tiruan.
- `Drivers/ServerDriver` (`AWANESIA_PROVISIONING_DRIVER=server`): akun Linux, domain/VHost OpenLiteSpeed, file, database, FTP, dan pemakaian resource lewat `server/awanesia-ctl` (sudo tanpa argumen; baris pertama stdin = JSON, sisanya = isi file). Operasi file berjalan sebagai user pelanggan (`run_as`), bukan root. Backup masih melempar "belum terhubung ke server"; terminal memakai Web Terminal (ttyd) di `AWANESIA_TERMINAL_URL`. Operasi root baru = fungsi baru di `ACTIONS` pada script itu, dengan validasi sendiri; jangan percaya validasi panel.
- Kepemilikan domain diputuskan `DomainRegistry` + tabel `service_domains` (domain unik). Jangan memanggil `addDomain` tanpa `claim()`. Daftar subdomain sistem: `awanesia.reserved_subdomains`, samakan dengan `/etc/awanesia/ctl.json`.
- Layanan kedaluwarsa: ditutup oleh `EnsureServiceAccess`, lalu ditangguhkan `services:suspend-expired` tiap jam.
- Controller panel (`app/Http/Controllers/Panel/*`) **hanya** bicara ke driver via `PanelController::driver()`. Batas paket dicek di controller (`assertLimit`), bukan di driver.
- Error untuk pengguna: lempar `ProvisioningException` (pesan Indonesia) → otomatis jadi flash error / JSON 422 (lihat `bootstrap/app.php`).
- Menambah driver sungguhan: buat kelas baru yang implement `ProvisioningDriver` (mis. SSH ke server + script, API HestiaCP/aaPanel, LXD API untuk VPS), daftarkan di `config/awanesia.php`, set env. Path file selalu relatif ke home akun dan wajib dinormalisasi (tolak `..`).

### Pembayaran

- `app/Services/Payment/MidtransGateway.php` — Snap via HTTP client (tanpa SDK). `order_id` Midtrans = `{nomor invoice}-{sufiks}`; webhook mencari invoice dengan `Str::beforeLast(order_id, '-')`.
- Webhook `POST /webhooks/midtrans` dikecualikan dari CSRF, wajib lolos `verifySignature` (sha512 order_id+status_code+gross_amount+server_key) dan cek nominal.
- Midtrans nonaktif kalau key kosong → UI hanya menampilkan bayar manual via WhatsApp.

## Struktur frontend

```
resources/js/
  app.jsx                 entry Inertia
  Pages/                  Landing, Auth/*, Client/*, Panel/*, Admin/*
  Layouts/                ClientLayout, PanelLayout (aksen slate), AdminLayout, AuthLayout
  Components/             AppShell (sidebar), ui.jsx (Card, Btn, Field, StatusBadge, Flash, Pagination, useConfirm, Logo, WhatsAppIcon),
                          Modal (portal), CopyField, SpecIcon, ChatWidget, Landing/*
  lib/                    format.js (formatRupiah, fmtDate, waLink), http.js, hooks.js, content.js (FAQ & nav landing)
```

Konvensi UI (desain asli KampusCloud dipertahankan): font Plus Jakarta Sans, aksen `indigo-600` + `emerald`, kartu `rounded-3xl border-slate-200`, tombol `rounded-xl`, animasi `animate-fade-up`/`reveal`. Kelas utilitas tambahan di `resources/css/app.css` (`.input`, `.label`, `.table-base`). Ikon dari `lucide-react` (v1 tidak punya ikon brand; WhatsApp pakai `WhatsAppIcon`). Jangan pakai `window.alert/confirm/prompt`; pakai `useConfirm()` atau `Modal`. Elemen `fixed` di dalam halaman harus lewat portal (parent `<main>` punya transform animasi).

Alias import `@/` = `resources/js/`.

## Konvensi backend

- Uang = integer Rupiah. Tanggal dikirim ke frontend sebagai ISO 8601.
- Validasi di controller (`$request->validate`) dengan pesan Indonesia bila perlu.
- Kepemilikan: panel lewat middleware `service.access` (pemilik/admin, layanan harus aktif); admin lewat middleware `admin`.
- Setiap fitur baru: tambahkan test di `tests/Feature`. `tests/TestCase.php` mengarahkan FakeDriver ke folder temp dan mematikan Vite.

## Belum dikerjakan (ide lanjutan)

`ServerDriver` untuk backup; reset password via email, invoice PDF, notifikasi email/WA otomatis (invoice baru, H-7 jatuh tempo), upgrade/downgrade paket prorata, Email hosting, phpMyAdmin/SSO, CI GitHub Actions.
