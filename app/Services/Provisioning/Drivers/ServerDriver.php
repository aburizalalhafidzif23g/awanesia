<?php

namespace App\Services\Provisioning\Drivers;

use App\Models\Service;
use App\Models\ServiceDomain;
use App\Services\Provisioning\ProvisioningDriver;
use App\Services\Provisioning\ProvisioningException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Process;

/**
 * Driver server sungguhan: Linux user + VHost OpenLiteSpeed di hosting-server.
 *
 * Panel berjalan sebagai `nobody`, jadi semua operasi root lewat script
 * server/awanesia-ctl (sudo tanpa argumen, perintah JSON lewat stdin).
 *
 * Tahap ini mencakup akun hosting, domain, dan pemakaian resource. Modul lain
 * (file, database, FTP, backup, terminal) menolak dengan pesan jelas, bukan simulasi.
 */
class ServerDriver implements ProvisioningDriver
{
    /** @var list<string> */
    private array $command;

    public function __construct(array $config = [])
    {
        $this->command = $config['command'] ?? ['sudo', '-n', '/usr/local/sbin/awanesia-ctl'];
    }

    // ================= akun =================

    public function createAccount(Service $service): string
    {
        if ($service->plan->type !== 'shared') {
            throw new ProvisioningException('Paket VPS belum bisa dibuat otomatis.');
        }

        return $this->call($service, 'create_account', ['domain' => $service->domain, 'password' => $service->password])['ref'];
    }

    public function suspendAccount(Service $service): void
    {
        $this->call($service, 'suspend_account');
    }

    public function unsuspendAccount(Service $service): void
    {
        $this->call($service, 'unsuspend_account');
    }

    public function terminateAccount(Service $service): void
    {
        $this->call($service, 'terminate_account');
    }

    public function usage(Service $service): array
    {
        $u = $this->call($service, 'usage');

        return [
            'disk_used_mb' => $u['disk_used_mb'],
            'disk_limit_mb' => (int) ($service->plan?->limit('disk_mb') ?? 1024),
            'cpu_percent' => $u['cpu_percent'],
            'ram_percent' => $u['ram_percent'],
            'ip' => '', // server di belakang Cloudflare Tunnel, tidak punya IP publik
        ];
    }

    // ================= domain =================

    public function listDomains(Service $service): array
    {
        $suffix = '.'.config('awanesia.domain');

        return $service->domains()->orderBy('id')->get()->map(fn (ServiceDomain $d) => [
            'domain' => $d->domain,
            'type' => $d->type,
            // HTTPS diurus Cloudflare. Sertifikat gratisnya hanya mencakup satu tingkat subdomain.
            'ssl' => str_ends_with($d->domain, $suffix) && ! str_contains(substr($d->domain, 0, -strlen($suffix)), '.'),
            'ssl_expires_at' => null,
            'document_root' => $d->document_root,
        ])->all();
    }

    public function addDomain(Service $service, string $domain, string $type): void
    {
        $this->call($service, 'add_domain', ['domain' => $domain, 'type' => $type]);
    }

    public function removeDomain(Service $service, string $domain): void
    {
        $this->call($service, 'remove_domain', ['domain' => $domain]);
    }

    public function issueSsl(Service $service, string $domain): void
    {
        throw new ProvisioningException('HTTPS diatur lewat Cloudflare. Hubungi admin untuk mengaktifkannya di domain ini.');
    }

    // ================= belum tersedia =================

    public function listFiles(Service $service, string $path): array
    {
        $this->notYet('File Manager');
    }

    public function readFile(Service $service, string $path): string
    {
        $this->notYet('File Manager');
    }

    public function writeFile(Service $service, string $path, string $contents): void
    {
        $this->notYet('File Manager');
    }

    public function makeDirectory(Service $service, string $path): void
    {
        $this->notYet('File Manager');
    }

    public function deletePath(Service $service, string $path): void
    {
        $this->notYet('File Manager');
    }

    public function renamePath(Service $service, string $from, string $to): void
    {
        $this->notYet('File Manager');
    }

    public function listDatabases(Service $service): array
    {
        return [];
    }

    public function createDatabase(Service $service, string $name, string $user, string $password): void
    {
        $this->notYet('Database');
    }

    public function deleteDatabase(Service $service, string $name): void
    {
        $this->notYet('Database');
    }

    public function listFtpAccounts(Service $service): array
    {
        return [];
    }

    public function createFtpAccount(Service $service, string $user, string $password, string $directory): void
    {
        $this->notYet('Akun FTP');
    }

    public function deleteFtpAccount(Service $service, string $user): void
    {
        $this->notYet('Akun FTP');
    }

    public function listBackups(Service $service): array
    {
        return [];
    }

    public function createBackup(Service $service): void
    {
        $this->notYet('Backup');
    }

    public function restoreBackup(Service $service, string $id): void
    {
        $this->notYet('Backup');
    }

    public function deleteBackup(Service $service, string $id): void
    {
        $this->notYet('Backup');
    }

    public function runCommand(Service $service, string $command, string $cwd): array
    {
        $this->notYet('Terminal di panel');
    }

    // ================= helper =================

    private function notYet(string $feature): never
    {
        throw new ProvisioningException("{$feature} belum terhubung ke server.");
    }

    private function call(Service $service, string $action, array $data = []): array
    {
        $result = Process::timeout(120)
            ->input(json_encode(['action' => $action, 'user' => $service->username, 'service_id' => $service->id] + $data))
            ->run($this->command);

        $response = json_decode($result->output(), true);
        if (($response['ok'] ?? false) === true) {
            return $response['data'];
        }
        // Isi input tidak dicatat karena bisa memuat password.
        Log::error('awanesia-ctl gagal', [
            'action' => $action, 'service' => $service->id, 'exit' => $result->exitCode(),
            'error' => $response['error'] ?? trim($result->errorOutput()),
        ]);

        throw new ProvisioningException($response['error'] ?? 'Server hosting tidak bisa dihubungi. Coba lagi atau hubungi admin.');
    }
}
