<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use App\Services\Provisioning\DomainRegistry;
use App\Services\Provisioning\ProvisioningException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class DomainController extends PanelController
{
    public function index(Service $service): Response
    {
        return $this->page('Domains', $service, [
            'domains' => $this->driver($service)->listDomains($service),
        ]);
    }

    public function store(Request $request, Service $service, DomainRegistry $registry): RedirectResponse
    {
        $data = $request->validate([
            'domain' => ['required', 'string', 'max:253', 'regex:/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/'],
            'type' => ['required', 'in:addon,subdomain'],
        ], ['domain.regex' => 'Format domain tidak valid (contoh: tokoku.com).']);

        $d = $this->driver($service);
        $count = count(array_filter($d->listDomains($service), fn ($x) => $x['type'] !== 'subdomain'));
        if ($data['type'] === 'addon') {
            $this->assertLimit($service, 'domains', $count, 'domain');
        }
        // Klaim dulu di database (unik), baru sentuh server. Gagal di server = klaim dilepas.
        $claim = $registry->claim($service, $data['domain'], $data['type']);
        try {
            $d->addDomain($service, $data['domain'], $data['type']);
        } catch (\Throwable $e) {
            $claim->delete();
            throw $e;
        }

        return back()->with('success', "Domain {$data['domain']} ditambahkan.");
    }

    public function ssl(Request $request, Service $service): RedirectResponse
    {
        $domain = $request->validate(['domain' => ['required', 'string']])['domain'];
        $this->driver($service)->issueSsl($service, $domain);

        return back()->with('success', "SSL untuk {$domain} terpasang.");
    }

    public function destroy(Request $request, Service $service): RedirectResponse
    {
        $domain = $request->validate(['domain' => ['required', 'string']])['domain'];
        $claim = $service->domains()->where('domain', $domain)->first();
        if (! $claim || $claim->type === 'primary') {
            throw new ProvisioningException('Domain ini tidak bisa dihapus.');
        }
        $this->driver($service)->removeDomain($service, $domain);
        $claim->delete();

        return back()->with('success', "Domain {$domain} dihapus.");
    }
}
