<?php

namespace App\Services\Provisioning\Drivers;

use App\Models\Service;
use App\Services\Provisioning\ProvisioningDriver;
use App\Services\Provisioning\ProvisioningException;
use FilesystemIterator;
use Illuminate\Support\Str;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use ZipArchive;

/**
 * Driver simulasi untuk development / demo sebelum server sungguhan siap.
 *
 * - File manager memakai folder sandbox sungguhan: {root}/{username}/home
 * - Database, domain, FTP disimpan di {root}/{username}/state.json
 * - Backup = file zip sungguhan dari folder home: {root}/{username}/backups
 * - Terminal = shell tiruan dengan perintah dasar (ls, cd, cat, mkdir, ...)
 */
class FakeDriver implements ProvisioningDriver
{
    private string $root;

    public function __construct(array $config = [])
    {
        $this->root = rtrim($config['root'] ?? storage_path('app/private/hosting'), '/');
    }

    // ================= akun =================

    public function createAccount(Service $service): string
    {
        $home = $this->home($service);
        foreach (['public_html', 'logs', 'tmp'] as $dir) {
            @mkdir("{$home}/{$dir}", 0775, true);
        }
        @mkdir($this->base($service).'/backups', 0775, true);
        $index = "{$home}/public_html/index.html";
        if (! is_file($index)) {
            $brand = config('awanesia.brand');
            file_put_contents($index, "<!doctype html>\n<html lang=\"id\">\n<head><meta charset=\"utf-8\"><title>{$service->domain}</title></head>\n<body style=\"font-family:sans-serif;text-align:center;padding:4rem\">\n  <h1>{$service->domain} sudah online 🚀</h1>\n  <p>Di-hosting oleh {$brand}. Ganti file ini lewat File Manager.</p>\n</body>\n</html>\n");
        }
        $state = $this->state($service);
        if (empty($state['domains'])) {
            $state['domains'] = [[
                'domain' => $service->domain, 'type' => 'primary', 'ssl' => true,
                'ssl_expires_at' => now()->addDays(90)->toDateString(), 'document_root' => 'public_html',
            ]];
        }
        $state['suspended'] = false;
        $this->saveState($service, $state);

        return 'fake-'.$service->username;
    }

    public function suspendAccount(Service $service): void
    {
        $this->patchState($service, fn ($s) => ['suspended' => true] + $s);
    }

    public function unsuspendAccount(Service $service): void
    {
        $this->patchState($service, fn ($s) => ['suspended' => false] + $s);
    }

    public function terminateAccount(Service $service): void
    {
        $this->rrmdir($this->base($service));
    }

    public function usage(Service $service): array
    {
        $seed = crc32($service->username);

        return [
            'disk_used_mb' => round($this->dirSize($this->home($service)) / 1048576, 2),
            'disk_limit_mb' => (int) ($service->plan?->limit('disk_mb') ?? 1024),
            'cpu_percent' => 5 + ($seed % 25),
            'ram_percent' => 20 + ($seed % 35),
            'ip' => '103.28.'.(10 + $seed % 200).'.'.(20 + intdiv($seed, 7) % 200),
            // Simulasi tidak punya proses atau service sungguhan, jadi tidak dikarang.
            'processes' => null,
            'services' => [],
        ];
    }

    // ================= file manager =================

    public function listFiles(Service $service, string $path): array
    {
        $dir = $this->resolve($service, $path);
        if (! is_dir($dir)) {
            throw new ProvisioningException('Folder tidak ditemukan.');
        }
        $items = [];
        foreach (new FilesystemIterator($dir) as $f) {
            $items[] = [
                'name' => $f->getFilename(),
                'type' => $f->isDir() ? 'dir' : 'file',
                'size' => $f->isDir() ? 0 : $f->getSize(),
                'modified' => $f->getMTime(),
            ];
        }
        usort($items, fn ($a, $b) => [$a['type'] !== 'dir', $a['name']] <=> [$b['type'] !== 'dir', $b['name']]);

        return $items;
    }

    public function readFile(Service $service, string $path): string
    {
        $file = $this->resolve($service, $path);
        if (! is_file($file)) {
            throw new ProvisioningException('File tidak ditemukan.');
        }
        if (filesize($file) > 1024 * 1024) {
            throw new ProvisioningException('File terlalu besar untuk dibuka di editor (maks. 1 MB).');
        }

        return file_get_contents($file);
    }

    public function writeFile(Service $service, string $path, string $contents): void
    {
        $this->assertWritable($service, strlen($contents));
        $file = $this->resolve($service, $path);
        if (is_dir($file)) {
            throw new ProvisioningException('Sudah ada folder dengan nama ini.');
        }
        @mkdir(dirname($file), 0775, true);
        file_put_contents($file, $contents);
    }

    public function makeDirectory(Service $service, string $path): void
    {
        $this->assertWritable($service, 0);
        $dir = $this->resolve($service, $path);
        if (file_exists($dir)) {
            throw new ProvisioningException('Nama sudah dipakai.');
        }
        mkdir($dir, 0775, true);
    }

    public function deletePath(Service $service, string $path): void
    {
        $target = $this->resolve($service, $path);
        if ($target === $this->home($service)) {
            throw new ProvisioningException('Folder home tidak bisa dihapus.');
        }
        is_dir($target) ? $this->rrmdir($target) : @unlink($target);
    }

    public function renamePath(Service $service, string $from, string $to): void
    {
        $src = $this->resolve($service, $from);
        $dst = $this->resolve($service, $to);
        if (! file_exists($src)) {
            throw new ProvisioningException('File tidak ditemukan.');
        }
        if (file_exists($dst)) {
            throw new ProvisioningException('Nama tujuan sudah dipakai.');
        }
        rename($src, $dst);
    }

    public function compressPath(Service $service, string $path): void
    {
        $this->assertWritable($service, 0);
        $src = $this->resolve($service, $path);
        if ($src === $this->home($service) || ! file_exists($src)) {
            throw new ProvisioningException('File atau folder tidak ditemukan.');
        }
        if (file_exists("{$src}.zip")) {
            throw new ProvisioningException('Sudah ada file zip dengan nama ini.');
        }
        $zip = new ZipArchive;
        $zip->open("{$src}.zip", ZipArchive::CREATE);
        if (is_file($src)) {
            $zip->addFile($src, basename($src));
        } else {
            $zip->addEmptyDir(basename($src));
            $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($src, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::SELF_FIRST);
            foreach ($it as $f) {
                if ($f->isLink()) {
                    continue;
                }
                $rel = basename($src).'/'.substr($f->getPathname(), strlen($src) + 1);
                $f->isDir() ? $zip->addEmptyDir($rel) : $zip->addFile($f->getPathname(), $rel);
            }
        }
        $zip->close();
    }

    public function extractArchive(Service $service, string $path): void
    {
        $file = $this->resolve($service, $path);
        $zip = new ZipArchive;
        if (! is_file($file) || $zip->open($file) !== true) {
            throw new ProvisioningException('File ini bukan arsip zip yang valid.');
        }
        try {
            $base = dirname($this->normalize($path));
            $size = 0;
            // Semua nama dicek sebelum satu file pun ditulis.
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $this->resolve($service, $base.'/'.$zip->getNameIndex($i));
                $size += $zip->statIndex($i)['size'];
            }
            $this->assertWritable($service, $size);
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $name = $zip->getNameIndex($i);
                str_ends_with($name, '/')
                    ? @mkdir($this->resolve($service, "{$base}/{$name}"), 0775, true)
                    : $this->writeFile($service, "{$base}/{$name}", (string) $zip->getFromIndex($i));
            }
        } finally {
            $zip->close();
        }
    }

    // ================= database =================

    public function listDatabases(Service $service): array
    {
        return $this->state($service)['databases'] ?? [];
    }

    public function createDatabase(Service $service, string $name, string $user, string $password): void
    {
        $this->patchState($service, function ($s) use ($name, $user) {
            foreach ($s['databases'] ?? [] as $db) {
                if ($db['name'] === $name) {
                    throw new ProvisioningException('Database dengan nama ini sudah ada.');
                }
            }
            $s['databases'][] = ['name' => $name, 'user' => $user, 'size_mb' => 0.1, 'created_at' => now()->toDateTimeString()];

            return $s;
        });
    }

    public function deleteDatabase(Service $service, string $name): void
    {
        $this->patchState($service, function ($s) use ($name) {
            $s['databases'] = array_values(array_filter($s['databases'] ?? [], fn ($d) => $d['name'] !== $name));

            return $s;
        });
    }

    // ================= domain =================

    public function listDomains(Service $service): array
    {
        return $this->state($service)['domains'] ?? [];
    }

    public function addDomain(Service $service, string $domain, string $type): void
    {
        $this->patchState($service, function ($s) use ($service, $domain, $type) {
            foreach ($s['domains'] ?? [] as $d) {
                if ($d['domain'] === $domain) {
                    throw new ProvisioningException('Domain sudah terdaftar.');
                }
            }
            $docroot = 'public_html/'.str_replace('.', '-', $domain);
            @mkdir($this->home($service).'/'.$docroot, 0775, true);
            $s['domains'][] = ['domain' => $domain, 'type' => $type, 'ssl' => false, 'ssl_expires_at' => null, 'document_root' => $docroot];

            return $s;
        });
    }

    public function removeDomain(Service $service, string $domain): void
    {
        $this->patchState($service, function ($s) use ($domain) {
            $s['domains'] = array_values(array_filter($s['domains'] ?? [], fn ($d) => $d['domain'] !== $domain || $d['type'] === 'primary'));

            return $s;
        });
    }

    public function issueSsl(Service $service, string $domain): void
    {
        $this->patchState($service, function ($s) use ($domain) {
            foreach ($s['domains'] as &$d) {
                if ($d['domain'] === $domain) {
                    $d['ssl'] = true;
                    $d['ssl_expires_at'] = now()->addDays(90)->toDateString();
                }
            }

            return $s;
        });
    }

    // ================= FTP =================

    public function listFtpAccounts(Service $service): array
    {
        return $this->state($service)['ftp'] ?? [];
    }

    public function createFtpAccount(Service $service, string $user, string $password, string $directory): void
    {
        $this->patchState($service, function ($s) use ($user, $directory) {
            foreach ($s['ftp'] ?? [] as $f) {
                if ($f['user'] === $user) {
                    throw new ProvisioningException('User FTP sudah ada.');
                }
            }
            $s['ftp'][] = ['user' => $user, 'directory' => $directory, 'created_at' => now()->toDateTimeString()];

            return $s;
        });
    }

    public function deleteFtpAccount(Service $service, string $user): void
    {
        $this->patchState($service, function ($s) use ($user) {
            $s['ftp'] = array_values(array_filter($s['ftp'] ?? [], fn ($f) => $f['user'] !== $user));

            return $s;
        });
    }

    // ================= backup =================

    public function listBackups(Service $service): array
    {
        $dir = $this->base($service).'/backups';
        $list = [];
        foreach (glob("{$dir}/*.zip") ?: [] as $file) {
            $id = basename($file, '.zip');
            $list[] = [
                'id' => $id,
                'label' => 'Backup '.date('d M Y H:i', filemtime($file)),
                'size_mb' => round(filesize($file) / 1048576, 2),
                'created_at' => date('Y-m-d H:i:s', filemtime($file)),
            ];
        }

        return array_reverse($list);
    }

    public function createBackup(Service $service): void
    {
        if (! class_exists(ZipArchive::class)) {
            throw new ProvisioningException('Ekstensi zip PHP belum terpasang.');
        }
        $dir = $this->base($service).'/backups';
        @mkdir($dir, 0775, true);
        $home = $this->home($service);
        $zip = new ZipArchive;
        $zip->open($dir.'/'.date('Ymd-His').'-'.Str::lower(Str::random(4)).'.zip', ZipArchive::CREATE);
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($home, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::SELF_FIRST);
        foreach ($it as $f) {
            $rel = substr($f->getPathname(), strlen($home) + 1);
            $f->isDir() ? $zip->addEmptyDir($rel) : $zip->addFile($f->getPathname(), $rel);
        }
        $zip->addFromString('.awanesia-state.json', json_encode($this->state($service)));
        $zip->close();
    }

    public function restoreBackup(Service $service, string $id): void
    {
        $file = $this->backupFile($service, $id);
        $home = $this->home($service);
        $this->rrmdir($home);
        mkdir($home, 0775, true);
        $zip = new ZipArchive;
        $zip->open($file);
        $zip->extractTo($home);
        $zip->close();
        $stateFile = "{$home}/.awanesia-state.json";
        if (is_file($stateFile)) {
            $this->saveState($service, json_decode(file_get_contents($stateFile), true) ?: []);
            unlink($stateFile);
        }
    }

    public function deleteBackup(Service $service, string $id): void
    {
        unlink($this->backupFile($service, $id));
    }

    // ================= terminal =================

    public function runCommand(Service $service, string $command, string $cwd): array
    {
        $cwd = $this->normalize($cwd);
        $parts = preg_split('/\s+/', trim($command)) ?: [];
        $cmd = array_shift($parts) ?? '';
        $arg = implode(' ', $parts);
        $target = fn (string $p) => $this->normalize(str_starts_with($p, '/') || str_starts_with($p, '~') ? ltrim($p, '~/') : ($cwd === '' ? $p : "{$cwd}/{$p}"));
        $plain = array_values(array_filter($parts, fn ($p) => ! str_starts_with($p, '-')));

        $out = match ($cmd) {
            '' => '',
            'help' => "Perintah tersedia (simulasi): ls, cd, pwd, cat, mkdir, touch, rm, echo, whoami, hostname, date, uname, df, free, uptime, php, node, git, help",
            'pwd' => '/home/'.$service->username.($cwd ? "/{$cwd}" : ''),
            'whoami' => $service->username,
            'hostname' => 'srv1.'.config('awanesia.domain'),
            'date' => now()->format('D M j H:i:s T Y'),
            'uname' => 'Linux srv1 6.8.0-awanesia x86_64 GNU/Linux',
            'uptime' => ' '.now()->format('H:i:s').' up 42 days,  3:14,  1 user,  load average: 0.08, 0.12, 0.10',
            'df' => sprintf("Filesystem  Size  Used Avail Use%%  Mounted on\n/dev/zfs    %dM  %.1fM  -     -     /home/%s", $this->usage($service)['disk_limit_mb'], $this->usage($service)['disk_used_mb'], $service->username),
            'free' => "              total   used   free\nMem:          1024M   412M   612M",
            'php' => 'PHP 8.3.6 (cli) (built: simulasi)',
            'node' => 'v22.11.0',
            'git' => 'git version 2.43.0 (simulasi: gunakan File Manager / FTP untuk unggah kode)',
            'echo' => $arg,
            'ls' => implode('  ', array_map(fn ($i) => $i['type'] === 'dir' ? $i['name'].'/' : $i['name'], $this->listFiles($service, $plain ? $target($plain[0]) : $cwd))),
            'cat' => $plain ? $this->readFile($service, $target($plain[0])) : 'cat: operand kosong',
            'mkdir' => $plain ? tap('', fn () => $this->makeDirectory($service, $target($plain[0]))) : 'mkdir: operand kosong',
            'touch' => $plain ? tap('', fn () => file_exists($this->resolve($service, $target($plain[0]))) || $this->writeFile($service, $target($plain[0]), '')) : 'touch: operand kosong',
            'rm' => $plain ? tap('', fn () => $this->deletePath($service, $target($plain[0]))) : 'rm: operand kosong',
            'cd' => null,
            default => "{$cmd}: command not found (ketik 'help')",
        };

        if ($cmd === 'cd') {
            $next = ($plain[0] ?? '~') === '~' ? '' : $target($plain[0]);
            if (! is_dir($this->resolve($service, $next))) {
                return ['output' => "cd: {$arg}: Tidak ada folder tersebut", 'cwd' => $cwd];
            }

            return ['output' => '', 'cwd' => $next];
        }

        return ['output' => (string) $out, 'cwd' => $cwd];
    }

    // ================= helper =================

    private function base(Service $service): string
    {
        if (! preg_match('/^[a-z0-9_]+$/', $service->username)) {
            throw new ProvisioningException('Username layanan tidak valid.');
        }

        return "{$this->root}/{$service->username}";
    }

    private function home(Service $service): string
    {
        $home = $this->base($service).'/home';
        if (! is_dir($home)) {
            @mkdir($home, 0775, true);
        }

        return $home;
    }

    /** Normalisasi path relatif & tolak upaya keluar dari home ("../"). */
    private function normalize(string $path): string
    {
        $out = [];
        foreach (explode('/', str_replace('\\', '/', $path)) as $seg) {
            if ($seg === '' || $seg === '.') {
                continue;
            }
            if ($seg === '..') {
                if (! $out) {
                    throw new ProvisioningException('Akses di luar folder home tidak diizinkan.');
                }
                array_pop($out);

                continue;
            }
            $out[] = $seg;
        }

        return implode('/', $out);
    }

    private function resolve(Service $service, string $path): string
    {
        $rel = $this->normalize($path);
        $home = $this->home($service);
        $full = $home.($rel === '' ? '' : "/{$rel}");

        // Cek lokasi sebenarnya: symlink di dalam home tidak boleh menunjuk ke luar.
        // Path yang belum ada dicek lewat folder induk terdekat yang sudah ada.
        $probe = $full;
        while (! file_exists($probe) && ! is_link($probe)) {
            $probe = dirname($probe);
        }
        $real = realpath($probe);
        $realHome = realpath($home);
        if ($real === false || ($real !== $realHome && ! str_starts_with($real, $realHome.'/'))) {
            throw new ProvisioningException('Akses di luar folder home tidak diizinkan.');
        }

        return $full;
    }

    private function backupFile(Service $service, string $id): string
    {
        if (! preg_match('/^[A-Za-z0-9-]+$/', $id) || ! is_file($file = $this->base($service)."/backups/{$id}.zip")) {
            throw new ProvisioningException('Backup tidak ditemukan.');
        }

        return $file;
    }

    private function assertWritable(Service $service, int $extraBytes): void
    {
        $state = $this->state($service);
        if (! empty($state['suspended'])) {
            throw new ProvisioningException('Akun sedang ditangguhkan.');
        }
        $u = $this->usage($service);
        if (($u['disk_used_mb'] * 1048576 + $extraBytes) > $u['disk_limit_mb'] * 1048576) {
            throw new ProvisioningException('Kuota disk penuh. Upgrade paket atau hapus file lama.');
        }
    }

    private function state(Service $service): array
    {
        $file = $this->base($service).'/state.json';

        return is_file($file) ? (json_decode(file_get_contents($file), true) ?: []) : [];
    }

    private function saveState(Service $service, array $state): void
    {
        @mkdir($this->base($service), 0775, true);
        file_put_contents($this->base($service).'/state.json', json_encode($state, JSON_PRETTY_PRINT));
    }

    private function patchState(Service $service, callable $fn): void
    {
        $this->saveState($service, $fn($this->state($service)));
    }

    private function dirSize(string $dir): int
    {
        if (! is_dir($dir)) {
            return 0;
        }
        $size = 0;
        foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS)) as $f) {
            $size += $f->getSize();
        }

        return $size;
    }

    private function rrmdir(string $dir): void
    {
        if (! is_dir($dir)) {
            return;
        }
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
        foreach ($it as $f) {
            $f->isDir() ? rmdir($f->getPathname()) : unlink($f->getPathname());
        }
        rmdir($dir);
    }
}
