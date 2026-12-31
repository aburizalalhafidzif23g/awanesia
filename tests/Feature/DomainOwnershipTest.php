<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Service;
use App\Models\ServiceDomain;
use App\Models\User;
use App\Services\Billing\BillingService;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class DomainOwnershipTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PlanSeeder::class);
    }

    private function service(User $user, string $domain): Service
    {
        $billing = app(BillingService::class);
        $billing->markInvoicePaid($billing->createOrder($user, Plan::where('slug', 'bisnis')->first(), 'monthly', $domain)->invoice, 'manual');

        return Service::where('domain', $domain)->firstOrFail();
    }

    private function order(User $user, string $subdomain)
    {
        return $this->actingAs($user)->post('/client/order', ['plan_id' => Plan::first()->id, 'cycle' => 'monthly', 'subdomain' => $subdomain]);
    }

    public static function domainTerlarang(): array
    {
        return [
            'milik pelanggan lain' => ['korban.awanesia.id', 'subdomain'],
            'di bawah milik pelanggan lain' => ['x.korban.awanesia.id', 'addon'],
            'subdomain sistem' => ['panel.awanesia.id', 'subdomain'],
            'domain platform' => ['awanesia.id', 'addon'],
            'anak domain sendiri orang lain' => ['api.tokokorban.com', 'addon'],
            'sama dengan addon orang lain' => ['tokokorban.com', 'addon'],
            'akhiran publik' => ['co.id', 'addon'],
        ];
    }

    #[DataProvider('domainTerlarang')]
    public function test_domain_milik_orang_lain_ditolak(string $domain, string $type): void
    {
        $korban = User::factory()->create();
        $a = $this->service($korban, 'korban.awanesia.id');
        $this->actingAs($korban)->post("/panel/{$a->id}/domains", ['domain' => 'tokokorban.com', 'type' => 'addon'])->assertSessionHas('success');

        $lain = User::factory()->create();
        $b = $this->service($lain, 'lain.awanesia.id');
        $this->actingAs($lain)->post("/panel/{$b->id}/domains", ['domain' => $domain, 'type' => $type])->assertSessionHas('error');
        $this->assertSame(['lain.awanesia.id'], $b->domains()->pluck('domain')->all());
    }

    public function test_domain_sendiri_bisa_ditambah_lalu_dihapus(): void
    {
        $user = User::factory()->create();
        $s = $this->service($user, 'toko.awanesia.id');
        $this->actingAs($user)->post("/panel/{$s->id}/domains", ['domain' => 'blog.toko.awanesia.id', 'type' => 'subdomain'])->assertSessionHas('success');
        $this->post("/panel/{$s->id}/domains/remove", ['domain' => 'blog.toko.awanesia.id'])->assertSessionHas('success');
        $this->post("/panel/{$s->id}/domains/remove", ['domain' => 'toko.awanesia.id'])->assertSessionHas('error');
        $this->assertSame(['toko.awanesia.id'], ServiceDomain::pluck('domain')->all());
    }

    public function test_subdomain_sistem_tidak_bisa_dipesan(): void
    {
        $user = User::factory()->create();
        foreach (['term', 'panel', 'phpmyadmin'] as $name) {
            $this->order($user, $name)->assertSessionHasErrors('subdomain');
        }
        $this->assertSame(0, Order::count());
    }

    public function test_pesan_subdomain_sama_dua_kali_diarahkan_ke_tagihan_pertama(): void
    {
        $user = User::factory()->create();
        $this->order($user, 'toko');
        $invoice = Invoice::firstOrFail();
        $this->order($user, 'toko')->assertRedirect(route('client.invoices.show', $invoice))->assertSessionHas('error');
        $this->assertSame(1, Invoice::count());
    }

    public function test_tagihan_dobel_lama_yang_dibayar_memperpanjang_layanan(): void
    {
        $user = User::factory()->create();
        $billing = app(BillingService::class);
        $plan = Plan::first();
        $satu = $billing->createOrder($user, $plan, 'monthly', 'toko.awanesia.id');
        $dua = $billing->createOrder($user, $plan, 'monthly', 'toko.awanesia.id');
        $billing->markInvoicePaid($satu->invoice, 'manual');
        $sebelum = Service::firstOrFail()->expires_at;
        $billing->markInvoicePaid($dua->invoice, 'manual');

        $this->assertSame(1, Service::count());
        $this->assertSame('paid', $dua->invoice->fresh()->status);
        $this->assertTrue(Service::first()->expires_at->greaterThan($sebelum->addDays(27)));
    }

    public function test_pembayaran_untuk_domain_yang_sudah_milik_orang_lain_tetap_tercatat(): void
    {
        $billing = app(BillingService::class);
        $plan = Plan::first();
        $telat = $billing->createOrder(User::factory()->create(), $plan, 'monthly', 'toko.awanesia.id');
        $this->service($pemilik = User::factory()->create(), 'toko.awanesia.id');
        $billing->markInvoicePaid($telat->invoice, 'manual');

        $this->assertSame('paid', $telat->invoice->fresh()->status);
        $this->assertSame([$pemilik->id], Service::pluck('user_id')->all());
    }

    public function test_layanan_kedaluwarsa_ditutup_dan_ditangguhkan_lalu_aktif_lagi_setelah_diperpanjang(): void
    {
        $user = User::factory()->create();
        $s = $this->service($user, 'toko.awanesia.id');
        $masih = $this->service($user, 'masih.awanesia.id');
        $s->update(['expires_at' => now()->subMinute()]);

        $this->actingAs($user)->get("/panel/{$s->id}")->assertRedirect('/client')->assertSessionHas('error');
        $this->artisan('services:suspend-expired')->assertSuccessful();
        $this->assertSame('suspended', $s->fresh()->status);
        $this->assertSame('active', $masih->fresh()->status);

        $this->post("/client/services/{$s->id}/renew", ['cycle' => 'monthly']);
        app(BillingService::class)->markInvoicePaid(Invoice::latest('id')->first(), 'manual');
        $this->assertSame('active', $s->fresh()->status);
        $this->get("/panel/{$s->id}")->assertOk();
    }

    public function test_symlink_keluar_home_ditolak(): void
    {
        $user = User::factory()->create();
        $s = $this->service($user, 'toko.awanesia.id');
        symlink('/etc', $this->hostingRoot."/{$s->username}/home/public_html/x");
        $this->actingAs($user)->getJson("/panel/{$s->id}/files/read?path=public_html/x/hostname")->assertStatus(422);
        $this->post("/panel/{$s->id}/files/save", ['path' => 'public_html/x/baru.txt', 'contents' => 'x'])->assertSessionHas('error');
    }
}
