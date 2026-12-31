<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Plan;
use App\Services\Billing\BillingService;
use App\Services\Billing\PricingService;
use App\Services\Provisioning\DomainRegistry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function create(Request $request, PricingService $pricing): Response
    {
        $plans = Plan::where('is_active', true)->orderBy('sort')->get();
        $selected = $plans->firstWhere('slug', $request->query('plan')) ?? $plans->firstWhere('is_popular', true) ?? $plans->first();
        $cycle = $request->query('cycle') === 'yearly' ? 'yearly' : 'monthly';

        return Inertia::render('Client/Order', [
            'plans' => $plans->map->toPublicArray(),
            'selectedPlanId' => $selected?->id,
            'cycle' => $cycle,
            'initialQuote' => $selected ? $pricing->quote($selected, $cycle, $request->user())->toArray() : null,
            'studentStatus' => $request->user()->student_status,
        ]);
    }

    public function quote(Request $request, PricingService $pricing): JsonResponse
    {
        $data = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
            'cycle' => ['required', 'in:monthly,yearly'],
            'coupon' => ['nullable', 'string', 'max:40'],
        ]);

        return response()->json($pricing->quote(Plan::findOrFail($data['plan_id']), $data['cycle'], $request->user(), $data['coupon'] ?? null)->toArray());
    }

    public function store(Request $request, BillingService $billing, DomainRegistry $domains): RedirectResponse
    {
        $data = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
            'cycle' => ['required', 'in:monthly,yearly'],
            'subdomain' => ['required', 'string', 'min:3', 'max:30', 'regex:/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/'],
            'coupon' => ['nullable', 'string', 'max:40'],
        ], ['subdomain.regex' => 'Hanya huruf kecil, angka, dan tanda minus (tidak di awal/akhir).']);

        $plan = Plan::where('is_active', true)->findOrFail($data['plan_id']);
        $domain = $data['subdomain'].'.'.config('awanesia.domain');

        // Dikunci per domain supaya klik ganda atau dua pembeli bersamaan tidak membuat dua tagihan.
        return Cache::lock("order-domain:{$domain}", 10)->block(5, function () use ($request, $billing, $domains, $plan, $data, $domain) {
            if (! $domains->subdomainAvailable($data['subdomain'], $request->user()->id)) {
                throw ValidationException::withMessages(['subdomain' => 'Subdomain sudah dipakai, coba nama lain.']);
            }

            $pending = $request->user()->orders()->where('type', 'new')->where('domain', $domain)
                ->where('status', Order::STATUS_PENDING)->with('invoice')->latest()->first();
            if ($pending) {
                return redirect()->route('client.invoices.show', $pending->invoice)
                    ->with('error', 'Anda sudah memesan subdomain ini. Selesaikan tagihan ini, atau minta admin membatalkannya kalau ingin ganti paket.');
            }

            try {
                $order = $billing->createOrder($request->user(), $plan, $data['cycle'], $domain, $data['coupon'] ?? null);
            } catch (\DomainException $e) {
                throw ValidationException::withMessages(['coupon' => $e->getMessage()]);
            }

            return redirect()->route('client.invoices.show', $order->invoice)->with('success', 'Order dibuat. Silakan selesaikan pembayaran.');
        });
    }
}
