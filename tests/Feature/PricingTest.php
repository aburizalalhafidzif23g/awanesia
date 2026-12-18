<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Plan;
use App\Models\User;
use App\Services\Billing\BillingService;
use App\Services\Billing\PricingService;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingTest extends TestCase
{
    use RefreshDatabase;

    private PricingService $pricing;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PlanSeeder::class);
        $this->pricing = app(PricingService::class);
    }

    private function plan(string $slug): Plan
    {
        return Plan::where('slug', $slug)->firstOrFail();
    }

    public function test_harga_umum_bulanan_dan_tahunan_gratis_dua_bulan(): void
    {
        $this->assertSame(25000, $this->pricing->quote($this->plan('starter'), 'monthly')->total());
        $this->assertSame(250000, $this->pricing->quote($this->plan('starter'), 'yearly')->total());
        $this->assertSame(1500000, $this->pricing->quote($this->plan('vps'), 'yearly')->total());
    }

    public function test_harga_mahasiswa_hanya_untuk_yang_terverifikasi(): void
    {
        $pending = User::factory()->create(['student_status' => 'pending']);
        $student = User::factory()->student()->create();

        $this->assertSame(55000, $this->pricing->quote($this->plan('bisnis'), 'monthly', $pending)->total());
        $this->assertSame(45000, $this->pricing->quote($this->plan('bisnis'), 'monthly', $student)->total());
        $this->assertSame(450000, $this->pricing->quote($this->plan('bisnis'), 'yearly', $student)->total());
    }

    public function test_kupon_persen_dengan_batas_maksimal(): void
    {
        Coupon::create(['code' => 'HEMAT50', 'type' => 'percent', 'value' => 50, 'max_discount' => 20000]);
        $q = $this->pricing->quote($this->plan('bisnis'), 'monthly', null, 'hemat50');

        $this->assertNull($q->couponError);
        $this->assertSame(20000, $q->couponDiscount);
        $this->assertSame(35000, $q->total());
    }

    public function test_kupon_nominal_tidak_bisa_melebihi_subtotal(): void
    {
        Coupon::create(['code' => 'GRATIS', 'type' => 'fixed', 'value' => 999999]);
        $this->assertSame(0, $this->pricing->quote($this->plan('starter'), 'monthly', null, 'GRATIS')->total());
    }

    public function test_validasi_kupon(): void
    {
        $user = User::factory()->create();
        $starter = $this->plan('starter');

        Coupon::create(['code' => 'LEWAT', 'type' => 'percent', 'value' => 10, 'ends_at' => now()->subDay()]);
        Coupon::create(['code' => 'BELUM', 'type' => 'percent', 'value' => 10, 'starts_at' => now()->addDay()]);
        Coupon::create(['code' => 'HABIS', 'type' => 'percent', 'value' => 10, 'max_uses' => 1, 'used_count' => 1]);
        Coupon::create(['code' => 'VPSONLY', 'type' => 'percent', 'value' => 10, 'plan_ids' => [$this->plan('vps')->id]]);
        Coupon::create(['code' => 'TAHUNAN', 'type' => 'fixed', 'value' => 5000, 'billing_cycle' => 'yearly']);
        Coupon::create(['code' => 'OFF', 'type' => 'percent', 'value' => 10, 'is_active' => false]);

        $err = fn ($code, $cycle = 'monthly') => $this->pricing->quote($starter, $cycle, $user, $code)->couponError;
        $this->assertSame('Kupon sudah kedaluwarsa.', $err('LEWAT'));
        $this->assertSame('Kupon belum berlaku.', $err('BELUM'));
        $this->assertSame('Kuota kupon sudah habis.', $err('HABIS'));
        $this->assertSame('Kupon tidak berlaku untuk paket ini.', $err('VPSONLY'));
        $this->assertSame('Kupon hanya untuk tagihan tahunan.', $err('TAHUNAN'));
        $this->assertNull($err('TAHUNAN', 'yearly'));
        $this->assertSame('Kode kupon tidak ditemukan.', $err('OFF'));
        $this->assertSame('Kode kupon tidak ditemukan.', $err('NGAWUR'));
    }

    public function test_kupon_pengguna_baru_dan_batas_per_user(): void
    {
        $billing = app(BillingService::class);
        $user = User::factory()->create();
        Coupon::create(['code' => 'BARU', 'type' => 'percent', 'value' => 20, 'new_users_only' => true, 'max_uses_per_user' => 1]);
        Coupon::create(['code' => 'SEKALI', 'type' => 'fixed', 'value' => 1000, 'max_uses_per_user' => 1]);

        $this->assertNull($this->pricing->quote($this->plan('starter'), 'monthly', $user, 'BARU')->couponError);

        $order = $billing->createOrder($user, $this->plan('starter'), 'monthly', 'satu.awanesia.id', 'SEKALI');
        $billing->markInvoicePaid($order->invoice, 'manual');

        $this->assertSame('Kupon khusus pengguna baru.', $this->pricing->quote($this->plan('starter'), 'monthly', $user, 'BARU')->couponError);
        $this->assertSame('Kamu sudah memakai kupon ini.', $this->pricing->quote($this->plan('starter'), 'monthly', $user, 'SEKALI')->couponError);
        $this->assertSame(1, Coupon::where('code', 'SEKALI')->value('used_count'));
    }
}
