<?php

namespace App\Services\Provisioning;

use App\Models\Service;

/**
 * Kontrak semua operasi server. Panel klien & admin HANYA bicara lewat interface ini,
 * jadi driver simulasi (FakeDriver) bisa diganti driver server sungguhan
 * (mis. SSH + script, API HestiaCP/aaPanel, LXD API) tanpa menyentuh controller/UI.
 *
 * Semua path file relatif terhadap home akun (mis. "public_html/index.php").
 * Lempar ProvisioningException dengan pesan ramah-pengguna kalau operasi gagal.
 */
interface ProvisioningDriver
{
    // ---- siklus hidup akun ----
    /** Buat akun di server. Kembalikan provider_ref (id akun di server). */
    public function createAccount(Service $service): string;

    public function suspendAccount(Service $service): void;

    public function unsuspendAccount(Service $service): void;

    public function terminateAccount(Service $service): void;

    /** @return array{disk_used_mb: float, disk_limit_mb: int, cpu_percent: int, ram_percent: int, ip: string, processes: ?int, services: array<string, bool>} processes null / services kosong = tidak tersedia */
    public function usage(Service $service): array;

    // ---- file manager ----
    /** @return list<array{name: string, type: 'dir'|'file', size: int, modified: int}> */
    public function listFiles(Service $service, string $path): array;

    public function readFile(Service $service, string $path): string;

    public function writeFile(Service $service, string $path, string $contents): void;

    public function makeDirectory(Service $service, string $path): void;

    public function deletePath(Service $service, string $path): void;

    public function renamePath(Service $service, string $from, string $to): void;

    /** Buat {path}.zip di folder yang sama. */
    public function compressPath(Service $service, string $path): void;

    /** Ekstrak arsip zip ke folder tempat arsip itu berada; file bernama sama ditimpa. */
    public function extractArchive(Service $service, string $path): void;

    // ---- database (MariaDB) ----
    /** @return list<array{name: string, user: string, size_mb: float, created_at: string}> */
    public function listDatabases(Service $service): array;

    /** Buat database + user dengan nama/ password tertentu. */
    public function createDatabase(Service $service, string $name, string $user, string $password): void;

    public function deleteDatabase(Service $service, string $name): void;

    // ---- domain & SSL ----
    /** @return list<array{domain: string, type: 'primary'|'addon'|'subdomain', ssl: bool, ssl_expires_at: ?string, document_root: string}> */
    public function listDomains(Service $service): array;

    public function addDomain(Service $service, string $domain, string $type): void;

    public function removeDomain(Service $service, string $domain): void;

    public function issueSsl(Service $service, string $domain): void;

    // ---- FTP (chroot) ----
    /** @return list<array{user: string, directory: string, created_at: string}> */
    public function listFtpAccounts(Service $service): array;

    public function createFtpAccount(Service $service, string $user, string $password, string $directory): void;

    public function deleteFtpAccount(Service $service, string $user): void;

    // ---- backup ----
    /** @return list<array{id: string, label: string, size_mb: float, created_at: string}> */
    public function listBackups(Service $service): array;

    public function createBackup(Service $service): void;

    public function restoreBackup(Service $service, string $id): void;

    public function deleteBackup(Service $service, string $id): void;

    // ---- terminal ----
    /** Jalankan satu perintah dalam konteks akun. @return array{output: string, cwd: string} */
    public function runCommand(Service $service, string $command, string $cwd): array;
}
