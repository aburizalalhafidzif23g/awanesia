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

        User::updateOrCreate(['email' => env('ADMIN_EMAIL', 'admin@awanesia.id')], [
            'name' => 'Admin Awanesia',
            'password' => env('ADMIN_PASSWORD', 'ganti-password-ini'),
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
