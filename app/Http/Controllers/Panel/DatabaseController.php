<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Response;

class DatabaseController extends PanelController
{
    public function index(Service $service): Response
    {
        return $this->page('Databases', $service, [
            'databases' => $this->driver($service)->listDatabases($service),
            'prefix' => $service->username.'_',
            'phpmyadmin' => $service->driver === 'server' ? '/phpmyadmin/' : null,
        ]);
    }

    public function store(Request $request, Service $service): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:20', 'regex:/^[a-z0-9_]+$/'],
            'password' => ['nullable', 'string', 'min:8', 'max:64', self::PASSWORD_RULE],
        ], ['name.regex' => 'Gunakan huruf kecil, angka, atau underscore.', 'password.regex' => 'Password hanya boleh huruf, angka, dan simbol, tanpa spasi atau titik dua.']);

        $d = $this->driver($service);
        $this->assertLimit($service, 'databases', count($d->listDatabases($service)), 'database');
        $name = $this->prefixed($service, $data['name']);
        $password = ($data['password'] ?? null) ?: Str::password(16, symbols: false);
        $d->createDatabase($service, $name, $name, $password);

        return back()->with('success', "Database {$name} dibuat. User: {$name} · Password: {$password}");
    }

    public function destroy(Service $service, string $name): RedirectResponse
    {
        $this->driver($service)->deleteDatabase($service, $name);

        return back()->with('success', "Database {$name} dihapus.");
    }
}
