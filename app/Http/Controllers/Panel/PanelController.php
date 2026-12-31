<?php

namespace App\Http\Controllers\Panel;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Services\Provisioning\ProvisioningDriver;
use App\Services\Provisioning\ProvisioningException;
use App\Services\Provisioning\ProvisioningManager;
use Inertia\Inertia;
use Inertia\Response;

/** Dasar semua halaman control panel. Semua operasi server lewat driver(). */
abstract class PanelController extends Controller
{
    /** Sama dengan PASSWORD_RE di server/awanesia-ctl. */
    protected const PASSWORD_RULE = 'regex:/^[!-9;-~]+$/';

    public function __construct(protected ProvisioningManager $provisioning) {}

    protected function driver(Service $service): ProvisioningDriver
    {
        return $this->provisioning->for($service);
    }

    protected function page(string $component, Service $service, array $props = []): Response
    {
        $service->loadMissing('plan');

        return Inertia::render("Panel/{$component}", $props + [
            'service' => [
                'id' => $service->id,
                'domain' => $service->domain,
                'username' => $service->username,
                'plan' => $service->plan->name,
                'type' => $service->plan->type,
                'limits' => $service->plan->limits,
                'expires_at' => $service->expires_at?->toIso8601String(),
            ],
        ]);
    }

    /** Batas paket (jumlah DB, domain, FTP, ...). null/-1 = tak terbatas. */
    protected function assertLimit(Service $service, string $key, int $current, string $label): void
    {
        $max = $service->plan->limit($key);
        if ($max !== null && $max >= 0 && $current >= $max) {
            throw new ProvisioningException("Batas {$label} paket {$service->plan->name} sudah tercapai ({$max}). Upgrade paket untuk menambah.");
        }
    }

    /** Prefix nama DB/user ala cPanel: {username}_{nama}. */
    protected function prefixed(Service $service, string $name): string
    {
        return substr($service->username.'_'.$name, 0, 64);
    }
}
