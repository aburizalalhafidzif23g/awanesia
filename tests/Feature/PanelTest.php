<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Service;
use App\Models\User;
use App\Services\Billing\BillingService;
use App\Services\Provisioning\ProvisioningManager;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class PanelTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Service $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PlanSeeder::class);
        $this->user = User::factory()->create();
        $billing = app(BillingService::class);
        $order = $billing->createOrder($this->user, Plan::where('slug', 'starter')->first(), 'monthly', 'panel.awanesia.id');
        $billing->markInvoicePaid($order->invoice, 'manual');
        $this->service = Service::firstOrFail();
    }

    private function url(string $path = ''): string
    {
        return "/panel/{$this->service->id}{$path}";
    }

    public function test_file_manager_tulis_baca_rename_hapus(): void
    {
        $this->actingAs($this->user)->post($this->url('/files/save'), ['path' => 'public_html/info.php', 'contents' => '<?php echo 1;'])->assertSessionHas('success');
        $this->getJson($this->url('/files/read?path=public_html/info.php'))->assertJson(['contents' => '<?php echo 1;']);
        $this->post($this->url('/files/rename'), ['path' => 'public_html', 'from' => 'info.php', 'to' => 'i.php'])->assertSessionHas('success');
        $this->post($this->url('/files/upload'), ['path' => 'public_html', 'files' => [UploadedFile::fake()->createWithContent('a.txt', 'halo')]])->assertSessionHas('success');
        $this->post($this->url('/files/delete'), ['path' => 'public_html/i.php'])->assertSessionHas('success');

        $names = collect(app(ProvisioningManager::class)->for($this->service)->listFiles($this->service, 'public_html'))->pluck('name')->all();
        $this->assertSame(['a.txt', 'index.html'], $names);
    }

    public function test_zip_dan_ekstrak(): void
    {
        $this->actingAs($this->user)->post($this->url('/files/save'), ['path' => 'public_html/foto/a.txt', 'contents' => 'halo']);
        $this->post($this->url('/files/compress'), ['path' => 'public_html/foto'])->assertSessionHas('success');
        $this->post($this->url('/files/delete'), ['path' => 'public_html/foto']);
        $this->post($this->url('/files/extract'), ['path' => 'public_html/foto.zip'])->assertSessionHas('success');
        $this->getJson($this->url('/files/read?path=public_html/foto/a.txt'))->assertJson(['contents' => 'halo']);
    }

    public function test_zip_dengan_path_keluar_home_ditolak(): void
    {
        $file = "{$this->hostingRoot}/{$this->service->username}/home/public_html/jahat.zip";
        $zip = new \ZipArchive;
        $zip->open($file, \ZipArchive::CREATE);
        $zip->addFromString('aman.txt', 'x');
        $zip->addFromString('../../../jahat.txt', 'x');
        $zip->close();
        $this->actingAs($this->user)->post($this->url('/files/extract'), ['path' => 'public_html/jahat.zip'])->assertSessionHas('error');
        $this->assertFileDoesNotExist(dirname($file).'/aman.txt');
    }

    public function test_path_traversal_ditolak(): void
    {
        $this->actingAs($this->user)->from($this->url('/files'))
            ->post($this->url('/files/save'), ['path' => '../../etc/passwd', 'contents' => 'x'])
            ->assertSessionHas('error', 'Akses di luar folder home tidak diizinkan.');
        $this->getJson($this->url('/files/read?path=../state.json'))->assertStatus(422);
    }

    public function test_batas_database_paket_starter(): void
    {
        $this->actingAs($this->user);
        $this->post($this->url('/databases'), ['name' => 'satu'])->assertSessionHas('success');
        $this->post($this->url('/databases'), ['name' => 'dua'])->assertSessionHas('success');
        $this->post($this->url('/databases'), ['name' => 'tiga'])->assertSessionHas('error');
        $this->assertCount(2, app(ProvisioningManager::class)->for($this->service)->listDatabases($this->service));
    }

    public function test_ftp_tidak_tersedia_di_starter(): void
    {
        $this->actingAs($this->user)->post($this->url('/ftp'), ['user' => 'dev'])->assertSessionHas('error');
    }

    public function test_backup_dan_restore(): void
    {
        $this->actingAs($this->user)->post($this->url('/backups'))->assertSessionHas('success');
        $driver = app(ProvisioningManager::class)->for($this->service);
        $id = $driver->listBackups($this->service)[0]['id'];

        $driver->deletePath($this->service, 'public_html/index.html');
        $this->post($this->url("/backups/{$id}/restore"))->assertSessionHas('success');
        $this->assertStringContainsString('sudah online', $driver->readFile($this->service, 'public_html/index.html'));
    }

    public function test_terminal(): void
    {
        $this->actingAs($this->user)->postJson($this->url('/terminal'), ['command' => 'cd public_html', 'cwd' => ''])->assertJson(['cwd' => 'public_html']);
        $this->postJson($this->url('/terminal'), ['command' => 'ls', 'cwd' => 'public_html'])->assertJson(['output' => 'index.html']);
        $this->postJson($this->url('/terminal'), ['command' => 'cd ../..', 'cwd' => ''])->assertJsonPath('cwd', '');
    }

    public function test_layanan_suspend_tidak_bisa_buka_panel(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin)->post("/admin/services/{$this->service->id}/suspend")->assertSessionHas('success');
        $this->actingAs($this->user)->get($this->url())->assertRedirect('/client');
    }
}
