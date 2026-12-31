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

    private string $body = '';

    private array $reply = ['ok' => true, 'data' => ['ref' => 'srv-x', 'disk_used_mb' => 1.5, 'cpu_percent' => 2, 'ram_percent' => 3, 'processes' => 4, 'services' => ['lshttpd' => true, 'mariadb' => false]]];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PlanSeeder::class);
        config(['awanesia.provisioning.driver' => 'server']);
        Process::preventStrayProcesses();
        Process::fake(function ($process) {
            $this->assertSame(['sudo', '-n', '/usr/local/sbin/awanesia-ctl'], $process->command);
            [$header, $this->body] = explode("\n", $process->input, 2);
            $this->sent[] = json_decode($header, true);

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

    public function test_ringkasan_memakai_angka_server_dan_terminal_membuka_web_terminal(): void
    {
        $s = $this->buy();
        $this->actingAs($s->user)->get("/panel/{$s->id}")->assertInertia(fn ($p) => $p->where('usage.disk_used_mb', 1.5)->where('usage.cpu_percent', 2)
            ->where('usage.processes', 4)->where('usage.services.mariadb', false));
        $this->get("/panel/{$s->id}/terminal")->assertInertia(fn ($p) => $p->where('external.url', 'https://term.awanesia.id')->where('external.username', 'awtoko'));
        $this->postJson("/panel/{$s->id}/terminal", ['command' => 'ls'])->assertJson(['output' => 'Gunakan Web Terminal untuk menjalankan perintah.']);
    }

    public function test_database_ftp_dan_file_dikirim_ke_server(): void
    {
        $s = $this->buy();
        $this->reply = ['ok' => true, 'data' => []];
        $this->actingAs($s->user);

        $this->post("/panel/{$s->id}/databases", ['name' => 'web', 'password' => "Ra'ha\\sia1"])->assertSessionHas('success');
        $this->assertSame(['create_database', 'awtoko_web', "Ra'ha\\sia1"], [end($this->sent)['action'], end($this->sent)['name'], end($this->sent)['password']]);
        $this->post("/panel/{$s->id}/databases", ['name' => 'web', 'password' => 'ada spasi:nya'])->assertSessionHasErrors('password');

        $this->post("/panel/{$s->id}/ftp", ['user' => 'dev', 'directory' => 'public_html'])->assertSessionHas('success');
        $this->assertSame(['dev@toko.awanesia.id', 5120], [end($this->sent)['ftp_user'], end($this->sent)['quota_mb']]);

        $this->post("/panel/{$s->id}/files/save", ['path' => 'public_html/a.txt', 'contents' => "baris 1\nbaris 2"])->assertSessionHas('success');
        $this->assertSame(['write_file', 'public_html/a.txt', "baris 1\nbaris 2"], [end($this->sent)['action'], end($this->sent)['path'], $this->body]);
    }
}
