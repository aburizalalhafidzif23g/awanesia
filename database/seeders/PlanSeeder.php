<?php

namespace Database\Seeders;

use App\Models\Plan;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'slug' => 'starter',
                'name' => 'Starter',
                'tagline' => 'Untuk tugas kuliah, portofolio, dan website pribadi pertama.',
                'type' => 'shared',
                'price_monthly' => 25000,
                'price_monthly_student' => 20000,
                'limits' => ['disk_mb' => 1024, 'domains' => 1, 'databases' => 2, 'ftp_accounts' => 0, 'terminal' => 1],
                'specs' => [
                    ['icon' => 'disk', 'label' => '1 GB SSD'],
                    ['icon' => 'site', 'label' => '1 Website'],
                    ['icon' => 'db', 'label' => '2 MariaDB'],
                    ['icon' => 'terminal', 'label' => 'Web Terminal'],
                ],
                'features' => ['1 GB SSD Storage', '1 Website / Subdomain', '2 Database MariaDB', 'Web Terminal', 'SSL Gratis', 'File Manager & Backup'],
                'is_popular' => false,
                'sort' => 1,
            ],
            [
                'slug' => 'bisnis',
                'name' => 'Bisnis UMKM',
                'tagline' => 'Untuk toko online, company profile, dan proyek tim.',
                'type' => 'shared',
                'price_monthly' => 55000,
                'price_monthly_student' => 45000,
                'limits' => ['disk_mb' => 5120, 'domains' => 3, 'databases' => 5, 'ftp_accounts' => 3, 'terminal' => 1],
                'specs' => [
                    ['icon' => 'disk', 'label' => '5 GB SSD'],
                    ['icon' => 'site', 'label' => '3 Domain'],
                    ['icon' => 'db', 'label' => '5 MariaDB'],
                    ['icon' => 'ftp', 'label' => '3 FTP Chroot'],
                ],
                'features' => ['5 GB SSD Storage', '3 Domain', '5 Database MariaDB', '3 Akun FTP (chroot)', 'CS Prioritas', 'SSL Gratis', 'Web Terminal'],
                'is_popular' => true,
                'sort' => 2,
            ],
            [
                'slug' => 'vps',
                'name' => 'Slot VPS',
                'tagline' => 'Server sendiri dengan akses root penuh. Tahap 2.0.',
                'type' => 'vps',
                'price_monthly' => 150000,
                'price_monthly_student' => 120000,
                'badge' => 'Tahap 2.0',
                'limits' => ['disk_mb' => 15360, 'domains' => -1, 'databases' => -1, 'ftp_accounts' => -1, 'terminal' => 1, 'cpu_cores' => 1, 'ram_mb' => 1024, 'root' => 1],
                'specs' => [
                    ['icon' => 'cpu', 'label' => '1 Core'],
                    ['icon' => 'ram', 'label' => '1 GB RAM LXD'],
                    ['icon' => 'disk', 'label' => '15 GB ZFS'],
                    ['icon' => 'docker', 'label' => 'Docker Ready'],
                ],
                'features' => ['1 vCPU Core', '1 GB RAM (LXD)', '15 GB ZFS Storage', 'Akses Root Linux', 'Custom Port', 'Docker Ready'],
                'is_popular' => false,
                'sort' => 3,
            ],
        ];

        foreach ($plans as $plan) {
            Plan::updateOrCreate(['slug' => $plan['slug']], $plan + ['is_active' => true]);
        }
    }
}
