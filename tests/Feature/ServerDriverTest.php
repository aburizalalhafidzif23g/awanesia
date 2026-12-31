<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Service;
use App\Models\User;
use App\Services\Billing\BillingService;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Process;
use Tests\TestCase;

class ServerDriverTest extends TestCase
{
    use RefreshDatabase;

    /** @var list<array> perintah JSON yang dikirim ke awanesia-ctl */
    private array $sent = [];

    private array $reply = ['ok' => true, 'data' => ['ref' => 'srv-x', 'disk_used_mb' => 1.5, 'cpu_percent' => 2, 'ram_percent' => 3]];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PlanSeeder::class);
        config(['awanesia.provisioning.driver' => 'server']);
        Process::preventStrayProcesses();
        Process::fake(function ($process) {
            $this->assertSame(['sudo', '-n', '/usr/local/sbin/awanesia-ctl'], $process->command);
            $this->sent[] = json_decode($process->input, true);

            return Process::result(json_encode($this->reply), exitCode: $this->reply['ok'] ? 0 : 1);
        });
    }

    private function buy(string $plan = 'bisnis'): Service
    {
        $billing = app(BillingService::class);
        $order = $billing->createOrder(User::factory()->create(), Plan::where('slug', $plan)->first(), 'monthly', 'toko.awanesia.id');
        $billing->markInvoicePaid($order->invoice, 'manual');

        return Service::firstOrFail();
    }

    public function test_bayar_membuat_akun_di_server(): void
    {
        $s = $this->buy();
        $this->assertSame('active', $s->status);
        $this->assertSame('srv-x', $s->provider_ref);
        $this->assertSame([
            'action' => 'create_account', 'user' => 'awtoko', 'service_id' => $s->id,
            'domain' => 'toko.awanesia.id', 'password' => $s->password,
        ], $this->sent[0]);
    }

    public function test_server_gagal_layanan_tetap_pending_dan_bisa_diulang(): void
    {
        $this->reply = ['ok' => false, 'error' => 'Operasi di server gagal.'];
        $s = $this->buy();
        $this->assertSame('pending', $s->status);

        $this->reply = ['ok' => true, 'data' => ['ref' => 'srv-awtoko']];
        $this->actingAs(User::factory()->admin()->create())->post("/admin/services/{$s->id}/provision");
        $this->assertSame('active', $s->fresh()->status);
    }

    public function test_paket_vps_tidak_dibuat_sebagai_hosting(): void
    {
        $this->assertSame('pending', $this->buy('vps')->status);
        $this->assertSame([], $this->sent);
    }

    public function test_domain_gagal_di_server_klaimnya_dilepas(): void
    {
        $s = $this->buy();
        $this->reply = ['ok' => false, 'error' => 'Domain sudah dipakai di server.'];
        $this->actingAs($s->user)->post("/panel/{$s->id}/domains", ['domain' => 'tokoku.com', 'type' => 'addon'])
            ->assertSessionHas('error', 'Domain sudah dipakai di server.');
        $this->assertSame(1, $s->domains()->count());

        $this->reply = ['ok' => true, 'data' => []];
        $this->post("/panel/{$s->id}/domains", ['domain' => 'tokoku.com', 'type' => 'addon'])->assertSessionHas('success');
        $this->get("/panel/{$s->id}/domains")->assertInertia(fn ($p) => $p->where('domains.0.ssl', true)->where('domains.1.domain', 'tokoku.com')->where('domains.1.ssl', false));
    }

    public function test_ringkasan_memakai_angka_server_dan_modul_lain_jujur_belum_tersedia(): void
    {
        $s = $this->buy();
        $this->actingAs($s->user)->get("/panel/{$s->id}")->assertInertia(fn ($p) => $p->where('usage.disk_used_mb', 1.5)->where('usage.cpu_percent', 2));
        $this->post("/panel/{$s->id}/databases", ['name' => 'satu'])->assertSessionHas('error', 'Database belum terhubung ke server.');
        $this->from('/client')->get("/panel/{$s->id}/files")->assertRedirect('/client');
    }
}
