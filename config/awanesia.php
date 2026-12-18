<?php

return [
    'brand' => env('APP_NAME', 'Awanesia'),

    // Nomor WhatsApp admin / call center, format internasional tanpa "+".
    'whatsapp' => env('AWANESIA_WHATSAPP', '6281234567890'),
    'support_email' => env('AWANESIA_SUPPORT_EMAIL', 'halo@awanesia.id'),

    // Domain induk subdomain pelanggan.
    'domain' => env('AWANESIA_DOMAIN', 'awanesia.id'),

    // Bayar tahunan = harga bulanan x (12 - free_months).
    'yearly_free_months' => 2,

    // Akhiran email kampus yang diterima untuk verifikasi mahasiswa.
    'student_email_suffixes' => array_filter(array_map('trim', explode(',', env('AWANESIA_STUDENT_EMAIL_SUFFIXES', '.ac.id,.edu')))),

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
        ],
    ],
];
