// Konten statis landing page. Data paket & harga datang dari database (props `plans`).
export const NAV_LINKS = [
    { label: 'Fitur', href: '#fitur' },
    { label: 'Paket Harga', href: '#harga' },
    { label: 'Cara Kerja', href: '#cara-kerja' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Kontak', href: '#kontak' },
]

export const FAQS = [
    {
        q: 'Siapa yang bisa memakai harga mahasiswa?',
        a: 'Mahasiswa aktif. Daftar akun, lalu ajukan verifikasi di menu Profil dengan NIM dan email kampus (.ac.id). Setelah email kampus terkonfirmasi dan admin menyetujui, harga mahasiswa otomatis berlaku saat order.',
    },
    {
        q: 'Berapa lama layanan aktif setelah bayar?',
        a: 'Pembayaran online via Midtrans (QRIS, Virtual Account, e-wallet) terverifikasi otomatis dan layanan aktif dalam hitungan menit. Pembayaran manual via WhatsApp diverifikasi admin pada jam kerja.',
    },
    {
        q: 'Bisa dipakai untuk framework apa saja?',
        a: 'PHP (Laravel, CodeIgniter, WordPress), situs statis React/Vue, dan database MariaDB. Untuk Node.js, Python, atau Docker, pilih Slot VPS dengan akses root penuh.',
    },
    {
        q: 'Apa bedanya bayar bulanan dan tahunan?',
        a: 'Bayar tahunan cukup bayar 10 bulan: gratis 2 bulan dibanding bayar bulanan. Kamu bisa memperpanjang dari Client Area kapan saja.',
    },
    {
        q: 'Ada kode promo atau diskon?',
        a: 'Ada. Masukkan kode kupon di halaman order. Pantau promo terbaru lewat WhatsApp admin, termasuk promo khusus pengguna baru.',
    },
    {
        q: 'Bagaimana kalau butuh bantuan?',
        a: 'Hubungi call center kami lewat WhatsApp. Pelanggan Bisnis UMKM mendapat CS prioritas dengan antrean khusus.',
    },
]

export const SPEC_ICON_NAMES = ['cpu', 'ram', 'disk', 'site', 'db', 'ftp', 'terminal', 'docker']
