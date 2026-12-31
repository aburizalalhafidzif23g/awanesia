<?php

namespace Database\Seeders;

use App\Models\Coupon;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(PlanSeeder::class);

        // Lewat config, bukan env(): env() kosong setelah `php artisan config:cache`.
        $admin = config('awanesia.admin');
        if (app()->isProduction() && (strlen((string) $admin['password']) < 12 || $admin['password'] === 'ganti-password-ini')) {
            throw new \RuntimeException('Isi ADMIN_PASSWORD di .env (minimal 12 karakter, bukan password contoh) sebelum seeding di produksi.');
        }
        // firstOrCreate: seeding ulang saat deploy tidak menimpa password yang sudah diganti.
        User::firstOrCreate(['email' => $admin['email']], [
            'name' => 'Admin Awanesia',
            'password' => $admin['password'],
            'role' => User::ROLE_ADMIN,
            'phone' => config('awanesia.whatsapp'),
            'email_verified_at' => now(),
        ]);

        Coupon::updateOrCreate(['code' => 'MABA2026'], [
            'description' => 'Promo pengguna baru 20% (maks. Rp50rb)',
            'type' => 'percent', 'value' => 20, 'max_discount' => 50000,
            'new_users_only' => true, 'max_uses' => 200, 'max_uses_per_user' => 1,
            'ends_at' => now()->addMonths(3), 'is_active' => true,
        ]);
        Coupon::updateOrCreate(['code' => 'TAHUNAN10K'], [
            'description' => 'Potongan Rp10rb khusus tagihan tahunan',
            'type' => 'fixed', 'value' => 10000, 'billing_cycle' => 'yearly',
            'max_uses' => null, 'max_uses_per_user' => 1, 'is_active' => true,
        ]);

        if (app()->environment('local')) {
            $this->call(DemoSeeder::class);
        }
    }
}
