# Memasang panel di hosting-server (Tahap 2.0)

Prasyarat: Tahap 1.1 selesai (OpenLiteSpeed, lsphp83, MariaDB di container `hosting-server`). Semua perintah dijalankan sebagai root **di dalam container**, kecuali disebut lain. Ganti `domainanda.my.id` dengan domain Anda.

## 1. Siapkan kode

Di laptop, supaya RAM container tidak habis untuk build:

```bash
composer install --no-dev --optimize-autoloader
npm ci && npm run build
```

Hapus dulu isi lama `/var/www/SanPanel` kalau masih prototype, lalu salin seluruh folder proyek (termasuk `vendor` dan `public/build`, tanpa `node_modules`, `.git`, dan `.env`) ke `/var/www/SanPanel`.

```bash
cd /var/www/SanPanel
cp .env.example .env
nano .env
```

Yang wajib diisi di `.env`:

```ini
APP_ENV=production
APP_DEBUG=false
APP_URL=https://panel.domainanda.my.id
SESSION_SECURE_COOKIE=true
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_DATABASE=awanesia_core
DB_USERNAME=awanesia_panel
DB_PASSWORD=password-acak-yang-kuat
AWANESIA_DOMAIN=domainanda.my.id
AWANESIA_PROVISIONING_DRIVER=server
AWANESIA_FTP_HOST=ip-lan-ubuntu-host
ADMIN_EMAIL=email-anda
ADMIN_PASSWORD=password-admin-minimal-12-karakter
```

Database khusus panel (terpisah dari `sanpanel_admin`):

```bash
mariadb -e "CREATE DATABASE awanesia_core; CREATE USER 'awanesia_panel'@'127.0.0.1' IDENTIFIED BY 'password-acak-yang-kuat'; GRANT ALL ON awanesia_core.* TO 'awanesia_panel'@'127.0.0.1';"
```

## 2. Izin file

Kode dimiliki root. Hanya dua folder yang boleh ditulis panel, jadi celah di panel tidak bisa mengubah kodenya sendiri. Ini sengaja lebih ketat daripada `chown -R nobody:nogroup` di modul.

```bash
chown -R root:nogroup /var/www/SanPanel
chown -R nobody:nogroup storage bootstrap/cache
chmod 640 .env
```

## 3. Arahkan VHost ke folder `public`

**Wajib.** Kalau `docRoot` tetap `/var/www/SanPanel/`, file `.env` berisiko bisa diunduh siapa saja. Di `/usr/local/lsws/conf/vhosts/sanpanel_ui/vhconf.conf`:

```conf
docRoot                        /var/www/SanPanel/public/
index {
  useServer                    0
  indexFiles                   index.php
}
```

Bagian lain (phpMyAdmin, `lsphp_panel`, rewrite dengan `autoLoadHtaccess 1`) tetap.

## 4. Pasang awanesia-ctl

```bash
bash server/install.sh domainanda.my.id
```

Script ini memasang `/usr/local/sbin/awanesia-ctl`, `/etc/awanesia/ctl.json`, dan aturan sudo yang hanya mengizinkan `nobody` menjalankan script itu **tanpa argumen**. Cek dengan `sudo -l -U nobody`.

Supaya database pelanggan dibuat lewat `sanpanel_admin` (sesuai modul), **ganti dulu password bawaannya**, lalu simpan di file yang hanya bisa dibaca root:

```bash
mariadb -e "ALTER USER 'sanpanel_admin'@'127.0.0.1' IDENTIFIED BY 'password-baru-yang-kuat';"
install -m 600 /dev/null /etc/awanesia/db.cnf
nano /etc/awanesia/db.cnf
```

```ini
[client]
host=127.0.0.1
user=sanpanel_admin
password=password-baru-yang-kuat
```

Tanpa file ini, script memakai login root MariaDB lewat socket.

Untuk FTP, isi `/etc/pure-ftpd/conf/CreateHomeDir` dengan `no`, lalu `systemctl restart pure-ftpd`. Folder FTP sudah dibuat panel, dan opsi `yes` membuat Pure-FTPd menulis folder sebagai root di lokasi yang bisa dipengaruhi pelanggan.

Supaya upload di atas 2 MB bisa, tambahkan di `vhconf.conf` milik `sanpanel_ui`:

```conf
phpIniOverride {
  php_admin_value upload_max_filesize "20M"
  php_admin_value post_max_size "100M"
  php_admin_value memory_limit "256M"
}
```

## 5. Siapkan aplikasi

```bash
PHP=/usr/local/lsws/lsphp83/bin/php
$PHP artisan key:generate --force
runuser -u nobody -- $PHP artisan migrate --seed --force
runuser -u nobody -- $PHP artisan config:cache
/usr/local/lsws/bin/lswsctrl restart
```

Jadwal penangguhan layanan kedaluwarsa:

```bash
echo '* * * * * nobody cd /var/www/SanPanel && /usr/local/lsws/lsphp83/bin/php artisan schedule:run >/dev/null 2>&1' > /etc/cron.d/awanesia
```

## 6. Uji

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/       # 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/.env   # 404
```

Lalu daftar sebagai pelanggan, pesan subdomain `uji`, dan tandai lunas dari **Admin → Invoice**. Sekitar 5 detik kemudian:

```bash
id awuji
curl -s -H 'Host: uji.domainanda.my.id' http://127.0.0.1/
```

Lalu coba di panel: buat database dan buka phpMyAdmin dengan user-nya, buat akun FTP dan login lewat FileZilla di jaringan LAN, serta upload dan ekstrak file zip.

Kalau layanan tetap *pending*, lihat `storage/logs/laravel.log` dan `journalctl -t awanesia-ctl`, perbaiki, lalu tekan **provision** di Admin → Layanan. Aman diulang.

## Yang perlu diketahui

- **Hanya akun buatan panel** (awalan `aw`) yang bisa diubah. `sanutama` dan `u234421` tidak tersentuh.
- **Web Terminal**: tombol di panel membuka `https://term.domainanda.my.id` dari Tahap 1.1. Kalau alamatnya berbeda, isi `AWANESIA_TERMINAL_URL`.
- **Status layanan** di Ringkasan dibaca dari `systemctl is-active` untuk `lshttpd`, `mariadb`, `pure-ftpd`, dan `sanpanel-terminal`.
- **Suspend** mengunci website, terminal, database, dan FTP sekaligus.
- **Terminate** menghapus akun Linux, database, dan FTP, tetapi home dan isi databasenya diarsipkan dulu di `/var/backups/awanesia` (hanya root). Bersihkan arsip lama secara berkala.
- **Log website** disimpan di `/var/log/awanesia/<user>`, dan `/home/<user>/logs` adalah symlink ke sana. Kalau folder lognya milik pelanggan, ia bisa membuat web server menulis ke file lain.
- **Subdomain bertingkat** (`blog.toko.domainanda.my.id`) tidak tercakup sertifikat gratis Cloudflare, jadi HTTPS-nya gagal kecuali memakai sertifikat tambahan.
- **Domain sendiri (addon)** perlu ditambahkan manual sebagai rute di Cloudflare Tunnel.
- **Kuota disk** dipaksakan di File Manager dan FTP. File yang dibuat lewat terminal atau script PHP, dan isi database, belum dibatasi.
- Jangan mengubah konfigurasi yang sama lewat WebAdmin OpenLiteSpeed saat panel sedang membuat akun. Salinan sebelum perubahan terakhir ada di `httpd_config.conf.awanesia.bak`.
- Belum terhubung ke server: backup di panel.
