<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Inertia\Response;

class BackupController extends PanelController
{
    private const MAX_BACKUPS = 5;

    public function index(Service $service): Response
    {
        return $this->page('Backups', $service, [
            'backups' => $this->driver($service)->listBackups($service),
            'max' => self::MAX_BACKUPS,
        ]);
    }

    public function store(Service $service): RedirectResponse
    {
        $d = $this->driver($service);
        $this->assertLimitCount(count($d->listBackups($service)));
        $d->createBackup($service);

        return back()->with('success', 'Backup dibuat.');
    }

    public function restore(Service $service, string $id): RedirectResponse
    {
        $this->driver($service)->restoreBackup($service, $id);

        return back()->with('success', 'Backup dipulihkan.');
    }

    public function destroy(Service $service, string $id): RedirectResponse
    {
        $this->driver($service)->deleteBackup($service, $id);

        return back()->with('success', 'Backup dihapus.');
    }

    private function assertLimitCount(int $count): void
    {
        if ($count >= self::MAX_BACKUPS) {
            throw new \App\Services\Provisioning\ProvisioningException('Maksimal '.self::MAX_BACKUPS.' backup. Hapus backup lama dulu.');
        }
    }
}
