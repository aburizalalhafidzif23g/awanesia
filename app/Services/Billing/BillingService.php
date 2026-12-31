<?php

namespace App\Services\Billing;

use App\Models\CouponRedemption;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Service;
use App\Models\User;
use App\Services\Provisioning\ProvisioningManager;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/** Alur order → invoice → lunas → layanan aktif. */
class BillingService
{
    public function __construct(
        private PricingService $pricing,
        private ProvisioningManager $provisioning,
    ) {}

    public function createOrder(User $user, Plan $plan, string $cycle, string $domain, ?string $couponCode = null): Order
    {
        $quote = $this->pricing->quote($plan, $cycle, $user, $couponCode);
        if ($couponCode && $quote->couponError) {
            throw new \DomainException($quote->couponError);
        }

        return DB::transaction(function () use ($user, $plan, $cycle, $domain, $quote) {
            $order = Order::create([
                'number' => $this->number('ORD'),
                'user_id' => $user->id,
                'plan_id' => $plan->id,
                'coupon_id' => $quote->coupon?->id,
                'type' => 'new',
                'billing_cycle' => $cycle,
                'domain' => strtolower($domain),
                'base_amount' => $quote->base,
                'student_discount' => $quote->studentDiscount,
                'cycle_discount' => $quote->cycleDiscount,
                'coupon_discount' => $quote->couponDiscount,
                'total' => $quote->total(),
            ]);
            $this->createInvoice($order);

            return $order;
        });
    }

    /** Buat order perpanjangan untuk layanan yang sudah ada. */
    public function createRenewal(Service $service, string $cycle): Order
    {
        $quote = $this->pricing->quote($service->plan, $cycle, $service->user);

        return DB::transaction(function () use ($service, $cycle, $quote) {
            $order = Order::create([
                'number' => $this->number('ORD'),
                'user_id' => $service->user_id,
                'plan_id' => $service->plan_id,
                'service_id' => $service->id,
                'type' => 'renew',
                'billing_cycle' => $cycle,
                'domain' => $service->domain,
                'base_amount' => $quote->base,
                'student_discount' => $quote->studentDiscount,
                'cycle_discount' => $quote->cycleDiscount,
                'coupon_discount' => 0,
                'total' => $quote->total(),
            ]);
            $this->createInvoice($order);

            return $order;
        });
    }

    public function createInvoice(Order $order): Invoice
    {
        return Invoice::create([
            'number' => $this->number('INV'),
            'user_id' => $order->user_id,
            'order_id' => $order->id,
            'amount' => $order->total,
            'status' => Invoice::STATUS_UNPAID,
            'due_at' => now()->addDays((int) config('awanesia.invoice_due_days', 3)),
        ]);
    }

    /**
     * Tandai invoice lunas dan aktifkan/perpanjang layanan. Idempotent:
     * aman dipanggil berkali-kali (webhook Midtrans bisa dikirim ulang).
     */
    public function markInvoicePaid(Invoice $invoice, string $method, ?string $ref = null, ?array $payload = null): Invoice
    {
        $service = DB::transaction(function () use ($invoice, $method, $ref, $payload) {
            /** @var Invoice $locked */
            $locked = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
            if ($locked->isPaid()) {
                return null;
            }
            $locked->update([
                'status' => Invoice::STATUS_PAID,
                'payment_method' => $method,
                'payment_ref' => $ref,
                'payment_payload' => $payload,
                'paid_at' => now(),
            ]);

            $order = $locked->order()->lockForUpdate()->first();
            $order->update(['status' => Order::STATUS_PAID, 'paid_at' => now()]);

            if ($order->coupon_id) {
                CouponRedemption::create([
                    'coupon_id' => $order->coupon_id, 'user_id' => $order->user_id,
                    'order_id' => $order->id, 'amount' => $order->coupon_discount,
                ]);
                $order->coupon()->increment('used_count');
            }

            return $order->type === 'renew' ? $this->extend($order) : $this->fulfil($order);
        });

        if ($service) {
            $this->provision($service);
        }

        return $invoice->refresh();
    }

    public function cancelOrder(Order $order): void
    {
        DB::transaction(function () use ($order) {
            $order->update(['status' => Order::STATUS_CANCELLED]);
            $order->invoice()->where('status', Invoice::STATUS_UNPAID)->update(['status' => Invoice::STATUS_VOID]);
        });
    }

    /**
     * Uang yang sudah masuk tidak boleh gagal dicatat. Kalau domainnya terlanjur aktif (tagihan
     * dobel lama, atau order batal yang tetap dibayar), perpanjang layanan milik orang yang sama.
     */
    private function fulfil(Order $order): ?Service
    {
        $existing = Service::where('domain', $order->domain)->first();
        if (! $existing) {
            return $this->createService($order);
        }
        if ($existing->user_id === $order->user_id && $existing->plan_id === $order->plan_id && $existing->status !== Service::STATUS_TERMINATED) {
            $order->update(['service_id' => $existing->id]);

            return $this->extend($order->refresh());
        }
        Log::critical('Pembayaran diterima, tetapi domain sudah dipakai. Perlu refund atau pindah domain.', [
            'order' => $order->number, 'domain' => $order->domain,
        ]);

        return null;
    }

    private function createService(Order $order): Service
    {
        $service = Service::create([
            'user_id' => $order->user_id,
            'plan_id' => $order->plan_id,
            'domain' => $order->domain,
            'username' => $this->username($order->domain),
            'password' => Str::password(14, symbols: false),
            'billing_cycle' => $order->billing_cycle,
            'status' => Service::STATUS_PENDING,
            'driver' => $this->provisioning->defaultDriverName(),
            'expires_at' => now()->addMonths(PricingService::CYCLES[$order->billing_cycle]),
        ]);
        $service->domains()->create(['domain' => $service->domain, 'type' => 'primary', 'document_root' => 'public_html']);
        $order->update(['service_id' => $service->id]);

        return $service;
    }

    private function extend(Order $order): Service
    {
        $service = $order->service;
        $from = $service->expires_at && $service->expires_at->isFuture() ? $service->expires_at : now();
        $service->update([
            'expires_at' => $from->copy()->addMonths(PricingService::CYCLES[$order->billing_cycle]),
            'billing_cycle' => $order->billing_cycle,
        ]);

        return $service;
    }

    /** Jalankan provisioning di luar transaksi DB; gagal = tetap pending, admin bisa ulangi. */
    public function provision(Service $service): void
    {
        $driver = $this->provisioning->for($service);
        try {
            if ($service->status === Service::STATUS_PENDING) {
                $ref = $driver->createAccount($service);
                $service->update(['provider_ref' => $ref, 'status' => Service::STATUS_ACTIVE, 'activated_at' => now()]);
            } elseif ($service->status === Service::STATUS_SUSPENDED) {
                $driver->unsuspendAccount($service);
                $service->update(['status' => Service::STATUS_ACTIVE]);
            }
        } catch (\Throwable $e) {
            Log::error('Provisioning gagal', ['service' => $service->id, 'error' => $e->getMessage()]);
        }
    }

    private function number(string $prefix): string
    {
        return $prefix.'-'.now()->format('ymd').'-'.strtoupper(Str::random(5));
    }

    private function username(string $domain): string
    {
        $base = 'aw'.substr(preg_replace('/[^a-z0-9]/', '', strtolower(explode('.', $domain)[0])), 0, 10);
        $name = $base;
        while (Service::where('username', $name)->exists()) {
            $name = $base.random_int(10, 99);
        }

        return $name;
    }
}
