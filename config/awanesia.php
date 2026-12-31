<?php

return [
    'brand' => env('APP_NAME', 'Awanesia'),

    // Nomor WhatsApp admin / call center, format internasional tanpa "+".
    'whatsapp' => env('AWANESIA_WHATSAPP', '6285777915663'),
    'support_email' => env('AWANESIA_SUPPORT_EMAIL', 'halo@awanesia.id'),

    // Domain induk subdomain pelanggan.
    'domain' => env('AWANESIA_DOMAIN', 'awanesia.id'),

    // Subdomain yang dipakai sistem dan tidak boleh dipesan pelanggan.
    // Samakan dengan "reserved" di /etc/awanesia/ctl.json pada server.
    'reserved_subdomains' => ['www', 'mail', 'panel', 'admin', 'api', 'ftp', 'ns1', 'ns2', 'term', 'phpmyadmin', 'pma'],

    // Alamat FTP yang ditampilkan ke pelanggan, mis. IP LAN server. Kosong = "hubungi admin".
    'ftp_host' => env('AWANESIA_FTP_HOST'),

    // Alamat Web Terminal (ttyd). Kosong = https://term.{domain}
    'terminal_url' => env('AWANESIA_TERMINAL_URL'),

    // Bayar tahunan = harga bulanan x (12 - free_months).
    'yearly_free_months' => 2,

    // Akhiran email kampus yang diterima untuk verifikasi mahasiswa.
    'student_email_suffixes' => array_filter(array_map('trim', explode(',', env('AWANESIA_STUDENT_EMAIL_SUFFIXES', '.ac.id,.edu')))),

    // Akun admin awal, dipakai seeder.
    'admin' => [
        'email' => env('ADMIN_EMAIL', 'admin@awanesia.id'),
        'password' => env('ADMIN_PASSWORD'),
    ],

    // Jatuh tempo invoice (hari) setelah dibuat.
    'invoice_due_days' => 3,

    'provisioning' => [
        'driver' => env('AWANESIA_PROVISIONING_DRIVER', 'fake'),
        'drivers' => [
            'fake' => [
                'class' => App\Services\Provisioning\Drivers\FakeDriver::class,
                // Sandbox file manager lokal: storage/app/private/hosting/{username}
                'root' => storage_path('app/private/hosting'),
            ],
            'server' => [
                'class' => App\Services\Provisioning\Drivers\ServerDriver::class,
                'command' => ['sudo', '-n', '/usr/local/sbin/awanesia-ctl'],
            ],
        ],
    ],
];
