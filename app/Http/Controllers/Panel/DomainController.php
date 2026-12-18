<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class DomainController extends PanelController
{
    public function index(Service $service): Response
    {
        return $this->page('Domains', $service, [
            'domains' => $this->driver($service)->listDomains($service),
            'nameservers' => ['ns1.'.config('awanesia.domain'), 'ns2.'.config('awanesia.domain')],
        ]);
    }

    public function store(Request $request, Service $service): RedirectResponse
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
        $d->addDomain($service, strtolower($data['domain']), $data['type']);

        return back()->with('success', "Domain {$data['domain']} ditambahkan. Arahkan nameserver/A record ke server kami.");
    }

    public function ssl(Request $request, Service $service): RedirectResponse
    {
        $domain = $request->validate(['domain' => ['required', 'string']])['domain'];
        $this->driver($service)->issueSsl($service, $domain);

        return back()->with('success', "SSL Let's Encrypt untuk {$domain} terpasang.");
    }

    public function destroy(Request $request, Service $service): RedirectResponse
    {
        $domain = $request->validate(['domain' => ['required', 'string']])['domain'];
        $this->driver($service)->removeDomain($service, $domain);

        return back()->with('success', "Domain {$domain} dihapus.");
    }
}
