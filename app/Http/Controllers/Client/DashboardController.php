<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Service;
use App\Services\Billing\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Client/Dashboard', [
            'services' => $user->services()->with('plan')->latest()->get()->map(fn (Service $s) => [
                'id' => $s->id,
                'domain' => $s->domain,
                'username' => $s->username,
                'status' => $s->status,
                'billing_cycle' => $s->billing_cycle,
                'expires_at' => $s->expires_at?->toIso8601String(),
                'plan' => $s->plan->toPublicArray(),
            ]),
            'unpaidInvoices' => $user->invoices()->where('status', Invoice::STATUS_UNPAID)->with('order.plan')->latest()->get()
                ->map(fn (Invoice $i) => ['id' => $i->id, 'number' => $i->number, 'amount' => $i->amount, 'plan' => $i->order->plan->name, 'due_at' => $i->due_at?->toIso8601String()]),
            'studentStatus' => $user->student_status,
        ]);
    }

    public function renew(Request $request, Service $service, BillingService $billing): RedirectResponse
    {
        abort_unless($service->user_id === $request->user()->id, 404);
        if ($service->status === Service::STATUS_TERMINATED) {
            return back()->with('error', 'Layanan ini sudah dihapus dan tidak bisa diperpanjang. Silakan pesan baru.');
        }
        $data = $request->validate(['cycle' => ['required', 'in:monthly,yearly']]);

        $existing = $service->orders()->where('type', 'renew')->where('status', 'pending')->latest()->first();
        $order = $existing ?? $billing->createRenewal($service, $data['cycle']);

        return redirect()->route('client.invoices.show', $order->invoice);
    }
}
