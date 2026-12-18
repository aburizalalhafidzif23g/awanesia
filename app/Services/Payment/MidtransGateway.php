<?php

namespace App\Services\Payment;

use App\Models\Invoice;
use App\Services\Billing\BillingService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Integrasi Midtrans Snap tanpa SDK (cukup HTTP client Laravel).
 * Docs: https://docs.midtrans.com/docs/snap-snap-integration-guide
 *       https://docs.midtrans.com/reference/handle-notifications
 */
class MidtransGateway
{
    public function __construct(private BillingService $billing) {}

    public function enabled(): bool
    {
        return filled(config('services.midtrans.server_key')) && filled(config('services.midtrans.client_key'));
    }

    public function isProduction(): bool
    {
        return (bool) config('services.midtrans.is_production');
    }

    public function snapJsUrl(): string
    {
        return $this->isProduction() ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';
    }

    private function snapApiUrl(): string
    {
        return ($this->isProduction() ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com').'/snap/v1/transactions';
    }

    /** Buat Snap token untuk invoice. order_id Midtrans = nomor invoice + sufiks percobaan. */
    public function createSnapToken(Invoice $invoice): string
    {
        $invoice->loadMissing('user', 'order.plan');
        $midtransOrderId = $invoice->number.'-'.now()->format('His').Str::lower(Str::random(2));

        $response = Http::withBasicAuth(config('services.midtrans.server_key'), '')
            ->acceptJson()
            ->timeout(15)
            ->post($this->snapApiUrl(), [
                'transaction_details' => ['order_id' => $midtransOrderId, 'gross_amount' => $invoice->amount],
                'item_details' => [[
                    'id' => $invoice->order->plan->slug,
                    'price' => $invoice->amount,
                    'quantity' => 1,
                    'name' => Str::limit($invoice->order->plan->name.' ('.($invoice->order->billing_cycle === 'yearly' ? 'Tahunan' : 'Bulanan').')', 50, ''),
                ]],
                'customer_details' => [
                    'first_name' => $invoice->user->name,
                    'email' => $invoice->user->email,
                    'phone' => $invoice->user->phone,
                ],
                'callbacks' => ['finish' => route('client.invoices.show', $invoice)],
            ]);

        if (! $response->successful() || ! $response->json('token')) {
            Log::error('Midtrans Snap gagal', ['invoice' => $invoice->number, 'body' => $response->body()]);
            throw new \RuntimeException('Gagal membuat sesi pembayaran Midtrans. Coba lagi atau bayar manual via WhatsApp.');
        }

        $invoice->update(['snap_token' => $response->json('token'), 'payment_ref' => $midtransOrderId]);

        return $response->json('token');
    }

    public function verifySignature(array $payload): bool
    {
        $expected = hash('sha512',
            ($payload['order_id'] ?? '').($payload['status_code'] ?? '').($payload['gross_amount'] ?? '').config('services.midtrans.server_key'));

        return hash_equals($expected, (string) ($payload['signature_key'] ?? ''));
    }

    /**
     * Proses HTTP notification dari Midtrans. Return status yang dicatat.
     * Pastikan signature sudah diverifikasi sebelum memanggil ini.
     */
    public function handleNotification(array $payload): string
    {
        $invoiceNumber = Str::beforeLast($payload['order_id'] ?? '', '-');
        $invoice = Invoice::where('number', $invoiceNumber)->first();
        if (! $invoice) {
            return 'ignored';
        }

        $status = $payload['transaction_status'] ?? '';
        $fraud = $payload['fraud_status'] ?? 'accept';
        $paid = ($status === 'settlement') || ($status === 'capture' && $fraud === 'accept');

        if ($paid) {
            if ((int) round((float) ($payload['gross_amount'] ?? 0)) !== $invoice->amount) {
                Log::warning('Midtrans: nominal tidak cocok', ['invoice' => $invoice->number, 'payload' => $payload]);

                return 'amount_mismatch';
            }
            $this->billing->markInvoicePaid($invoice, 'midtrans:'.($payload['payment_type'] ?? 'unknown'), $payload['order_id'], $payload);

            return 'paid';
        }

        if (in_array($status, ['deny', 'cancel', 'expire', 'failure'], true) && ! $invoice->isPaid()) {
            // Token lama tidak bisa dipakai lagi; pelanggan bisa minta token baru.
            $invoice->update(['snap_token' => null, 'payment_payload' => $payload]);
        }

        return $status ?: 'unknown';
    }
}
