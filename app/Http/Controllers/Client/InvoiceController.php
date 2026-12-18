<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Services\Payment\MidtransGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InvoiceController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Client/Invoices', [
            'invoices' => $request->user()->invoices()->with('order.plan')->latest()->get()->map(fn (Invoice $i) => $this->present($i)),
        ]);
    }

    public function show(Request $request, Invoice $invoice, MidtransGateway $midtrans): Response
    {
        $this->authorizeInvoice($request, $invoice);
        $invoice->load('order.plan', 'order.coupon', 'user');

        return Inertia::render('Client/InvoiceShow', [
            'invoice' => $this->present($invoice) + [
                'order' => [
                    'number' => $invoice->order->number,
                    'type' => $invoice->order->type,
                    'domain' => $invoice->order->domain,
                    'billing_cycle' => $invoice->order->billing_cycle,
                    'base_amount' => $invoice->order->base_amount,
                    'student_discount' => $invoice->order->student_discount,
                    'cycle_discount' => $invoice->order->cycle_discount,
                    'coupon_discount' => $invoice->order->coupon_discount,
                    'coupon' => $invoice->order->coupon?->code,
                    'service_id' => $invoice->order->service_id,
                ],
                'customer' => ['name' => $invoice->user->name, 'email' => $invoice->user->email],
            ],
            'midtrans' => [
                'enabled' => $midtrans->enabled(),
                'clientKey' => config('services.midtrans.client_key'),
                'snapJs' => $midtrans->snapJsUrl(),
                'sandbox' => ! $midtrans->isProduction(),
            ],
        ]);
    }

    public function pay(Request $request, Invoice $invoice, MidtransGateway $midtrans): JsonResponse
    {
        $this->authorizeInvoice($request, $invoice);
        if ($invoice->status !== Invoice::STATUS_UNPAID) {
            return response()->json(['message' => 'Invoice ini tidak bisa dibayar lagi.'], 422);
        }
        if (! $midtrans->enabled()) {
            return response()->json(['message' => 'Pembayaran online belum aktif. Silakan bayar manual via WhatsApp admin.'], 422);
        }

        try {
            $token = $invoice->snap_token ?: $midtrans->createSnapToken($invoice);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }

        return response()->json(['token' => $token]);
    }

    private function authorizeInvoice(Request $request, Invoice $invoice): void
    {
        abort_unless($invoice->user_id === $request->user()->id || $request->user()->isAdmin(), 404);
    }

    private function present(Invoice $i): array
    {
        return [
            'id' => $i->id,
            'number' => $i->number,
            'amount' => $i->amount,
            'status' => $i->status,
            'payment_method' => $i->payment_method,
            'plan' => $i->order->plan->name,
            'cycle' => $i->order->billing_cycle,
            'created_at' => $i->created_at->toIso8601String(),
            'due_at' => $i->due_at?->toIso8601String(),
            'paid_at' => $i->paid_at?->toIso8601String(),
        ];
    }
}
