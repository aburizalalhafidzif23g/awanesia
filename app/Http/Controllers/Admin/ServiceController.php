<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Services\Billing\BillingService;
use App\Services\Provisioning\ProvisioningManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status');
        $services = Service::with('user:id,name,email', 'plan:id,name')
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()->paginate(20)->withQueryString();

        return Inertia::render('Admin/Services', [
            'services' => $services->through(fn (Service $s) => [
                'id' => $s->id, 'domain' => $s->domain, 'username' => $s->username, 'status' => $s->status,
                'driver' => $s->driver, 'cycle' => $s->billing_cycle, 'plan' => $s->plan->name, 'user' => $s->user->only('name', 'email'),
                'expires_at' => $s->expires_at?->toIso8601String(),
            ]),
            'filters' => ['status' => $status],
        ]);
    }

    public function action(Service $service, string $action, ProvisioningManager $provisioning, BillingService $billing): RedirectResponse
    {
        $driver = $provisioning->for($service);

        match ($action) {
            'provision' => $billing->provision($service),
            'suspend' => tap($driver->suspendAccount($service), fn () => $service->update(['status' => Service::STATUS_SUSPENDED])),
            'unsuspend' => tap($driver->unsuspendAccount($service), fn () => $service->update(['status' => Service::STATUS_ACTIVE])),
            'terminate' => tap($driver->terminateAccount($service), function () use ($service) {
                $service->update(['status' => Service::STATUS_TERMINATED]);
                $service->domains()->where('type', '!=', 'primary')->delete();
            }),
        };

        return back()->with('success', "Aksi {$action} untuk {$service->domain} selesai.");
    }
}
