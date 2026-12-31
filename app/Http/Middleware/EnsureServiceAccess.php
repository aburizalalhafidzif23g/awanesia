<?php

namespace App\Http\Middleware;

use App\Models\Service;
use Closure;
use Illuminate\Http\Request;

/** Panel hanya untuk pemilik layanan (atau admin), dan layanan harus aktif serta belum kedaluwarsa. */
class EnsureServiceAccess
{
    public function handle(Request $request, Closure $next)
    {
        /** @var Service $service */
        $service = $request->route('service');
        $user = $request->user();
        abort_unless($service && ($service->user_id === $user->id || $user->isAdmin()), 404);

        if (! $service->isActive()) {
            return redirect()->route('client.dashboard')->with('error', match ($service->status) {
                Service::STATUS_PENDING => 'Layanan sedang disiapkan. Coba beberapa saat lagi.',
                Service::STATUS_SUSPENDED => 'Layanan ditangguhkan. Silakan perpanjang atau hubungi admin.',
                default => 'Layanan sudah tidak aktif.',
            });
        }

        // Berlaku langsung saat masa aktif habis, tanpa menunggu jadwal suspend. Admin tetap bisa masuk.
        if ($service->isExpired() && ! $user->isAdmin()) {
            return redirect()->route('client.dashboard')->with('error', 'Masa aktif layanan sudah habis. Silakan perpanjang.');
        }

        return $next($request);
    }
}
