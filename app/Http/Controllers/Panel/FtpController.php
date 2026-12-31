<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Response;

class FtpController extends PanelController
{
    public function index(Service $service): Response
    {
        return $this->page('Ftp', $service, [
            'accounts' => $this->driver($service)->listFtpAccounts($service),
            // Cloudflare Tunnel gratis tidak meneruskan FTP, jadi alamatnya diisi lewat .env.
            'host' => config('awanesia.ftp_host') ?: ($service->driver === 'server' ? null : 'ftp.'.$service->domain),
            'suffix' => '@'.$service->domain,
        ]);
    }

    public function store(Request $request, Service $service): RedirectResponse
    {
        $data = $request->validate([
            'user' => ['required', 'string', 'max:20', 'regex:/^[a-z0-9_]+$/'],
            'password' => ['nullable', 'string', 'min:8', 'max:64', self::PASSWORD_RULE],
            'directory' => ['nullable', 'string', 'max:200', 'not_regex:/\.\./'],
        ], ['password.regex' => 'Password hanya boleh huruf, angka, dan simbol, tanpa spasi atau titik dua.']);
        $d = $this->driver($service);
        $this->assertLimit($service, 'ftp_accounts', count($d->listFtpAccounts($service)), 'akun FTP');

        $user = $data['user'].'@'.$service->domain;
        $password = ($data['password'] ?? null) ?: Str::password(14, symbols: false);
        $dir = trim($data['directory'] ?? 'public_html', '/') ?: 'public_html';
        $d->createFtpAccount($service, $user, $password, $dir);

        return back()->with('success', "Akun FTP {$user} dibuat (chroot ke /{$dir}). Password: {$password}");
    }

    public function destroy(Service $service, string $user): RedirectResponse
    {
        $this->driver($service)->deleteFtpAccount($service, $user);

        return back()->with('success', "Akun FTP {$user} dihapus.");
    }
}
