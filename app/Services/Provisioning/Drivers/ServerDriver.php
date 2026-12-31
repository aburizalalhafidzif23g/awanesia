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
 * Backup belum tersambung: menolak dengan pesan jelas, bukan simulasi. Terminal memakai
 * Web Terminal (ttyd) dari Tahap 1.1, jadi perintah tidak pernah lewat panel.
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
            'disk_limit_mb' => $this->diskLimit($service),
            'cpu_percent' => $u['cpu_percent'],
            'ram_percent' => $u['ram_percent'],
            'ip' => '', // server di belakang Cloudflare Tunnel, tidak punya IP publik
            'processes' => $u['processes'],
            'services' => $u['services'],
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

    // ================= file manager =================

    public function listFiles(Service $service, string $path): array
    {
        return $this->call($service, 'list_files', ['path' => $path]);
    }

    public function readFile(Service $service, string $path): string
    {
        return $this->call($service, 'read_file', ['path' => $path]);
    }

    public function writeFile(Service $service, string $path, string $contents): void
    {
        $this->call($service, 'write_file', ['path' => $path, 'limit_mb' => $this->diskLimit($service)], $contents);
    }

    public function makeDirectory(Service $service, string $path): void
    {
        $this->call($service, 'make_dir', ['path' => $path]);
    }

    public function deletePath(Service $service, string $path): void
    {
        $this->call($service, 'delete_path', ['path' => $path]);
    }

    public function renamePath(Service $service, string $from, string $to): void
    {
        $this->call($service, 'rename_path', ['from' => $from, 'to' => $to]);
    }

    public function compressPath(Service $service, string $path): void
    {
        $this->call($service, 'zip_path', ['path' => $path, 'limit_mb' => $this->diskLimit($service)]);
    }

    public function extractArchive(Service $service, string $path): void
    {
        $this->call($service, 'unzip_file', ['path' => $path, 'limit_mb' => $this->diskLimit($service)]);
    }

    // ================= database =================

    public function listDatabases(Service $service): array
    {
        return $this->call($service, 'list_databases');
    }

    /** Di server, user database selalu sama dengan nama databasenya. */
    public function createDatabase(Service $service, string $name, string $user, string $password): void
    {
        $this->call($service, 'create_database', ['name' => $name, 'password' => $password]);
    }

    public function deleteDatabase(Service $service, string $name): void
    {
        $this->call($service, 'delete_database', ['name' => $name]);
    }

    // ================= FTP =================

    public function listFtpAccounts(Service $service): array
    {
        return $this->call($service, 'list_ftp');
    }

    public function createFtpAccount(Service $service, string $user, string $password, string $directory): void
    {
        $this->call($service, 'create_ftp', [
            'ftp_user' => $user, 'password' => $password, 'directory' => $directory, 'quota_mb' => $this->diskLimit($service),
        ]);
    }

    public function deleteFtpAccount(Service $service, string $user): void
    {
        $this->call($service, 'delete_ftp', ['ftp_user' => $user]);
    }

    // ================= belum tersedia =================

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
        throw new ProvisioningException('Gunakan Web Terminal untuk menjalankan perintah.');
    }

    // ================= helper =================

    private function notYet(string $feature): never
    {
        throw new ProvisioningException("{$feature} belum terhubung ke server.");
    }

    private function diskLimit(Service $service): int
    {
        return (int) ($service->plan?->limit('disk_mb') ?? 1024);
    }

    /** Baris pertama stdin = perintah JSON, sisanya = isi file (khusus write_file). */
    private function call(Service $service, string $action, array $data = [], string $body = ''): mixed
    {
        $result = Process::timeout(120)
            ->input(json_encode(['action' => $action, 'user' => $service->username, 'service_id' => $service->id] + $data)."\n".$body)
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
