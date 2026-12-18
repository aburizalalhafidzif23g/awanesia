<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Services\Billing\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InvoiceController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status');
        $invoices = Invoice::with('user:id,name,email', 'order.plan:id,name')
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()->paginate(20)->withQueryString();

        return Inertia::render('Admin/Invoices', [
            'invoices' => $invoices->through(fn (Invoice $i) => [
                'id' => $i->id, 'number' => $i->number, 'amount' => $i->amount, 'status' => $i->status,
                'user' => $i->user->only('name', 'email'), 'plan' => $i->order->plan->name, 'order' => $i->order->number,
                'payment_method' => $i->payment_method, 'payment_ref' => $i->payment_ref,
                'created_at' => $i->created_at->toIso8601String(), 'paid_at' => $i->paid_at?->toIso8601String(),
            ]),
            'filters' => ['status' => $status],
        ]);
    }

    /** Konfirmasi pembayaran manual (transfer/WA). Layanan otomatis aktif. */
    public function markPaid(Request $request, Invoice $invoice, BillingService $billing): RedirectResponse
    {
        $data = $request->validate(['reference' => ['nullable', 'string', 'max:100']]);
        if ($invoice->status !== Invoice::STATUS_UNPAID) {
            return back()->with('error', 'Invoice ini sudah tidak bisa ditandai lunas.');
        }
        $billing->markInvoicePaid($invoice, 'manual', $data['reference'] ?? 'konfirmasi admin '.$request->user()->name);

        return back()->with('success', "Invoice {$invoice->number} lunas. Layanan diaktifkan.");
    }
}
