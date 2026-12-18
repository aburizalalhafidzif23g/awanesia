<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Models\User;
use App\Services\Billing\BillingService;
use Illuminate\Database\Seeder;

/** Akun pelanggan demo dengan 1 layanan aktif, hanya untuk environment local. */
class DemoSeeder extends Seeder
{
    public function run(BillingService $billing): void
    {
        $user = User::updateOrCreate(['email' => 'demo@awanesia.id'], [
            'name' => 'Pelanggan Demo',
            'password' => env('DEMO_PASSWORD', 'demo12345'),
            'phone' => '081234567890',
            'role' => User::ROLE_CUSTOMER,
        ]);
        if ($user->services()->exists()) {
            return;
        }
        $order = $billing->createOrder($user, Plan::where('slug', 'bisnis')->firstOrFail(), 'monthly', 'demo.'.config('awanesia.domain'));
        $billing->markInvoicePaid($order->invoice, 'manual', 'seeder demo');
    }
}
