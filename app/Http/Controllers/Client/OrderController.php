<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Service;
use App\Services\Billing\BillingService;
use App\Services\Billing\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function store(Request $request, BillingService $billing): RedirectResponse
    {
        $data = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
            'cycle' => ['required', 'in:monthly,yearly'],
            'subdomain' => ['required', 'string', 'min:3', 'max:30', 'regex:/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/'],
            'coupon' => ['nullable', 'string', 'max:40'],
        ], ['subdomain.regex' => 'Hanya huruf kecil, angka, dan tanda minus (tidak di awal/akhir).']);

        $plan = Plan::where('is_active', true)->findOrFail($data['plan_id']);
        $domain = $data['subdomain'].'.'.config('awanesia.domain');

        $reserved = ['www', 'mail', 'panel', 'admin', 'api', 'ftp', 'ns1', 'ns2'];
        $taken = in_array($data['subdomain'], $reserved, true)
            || Service::where('domain', $domain)->exists()
            || Order::where('domain', $domain)->where('status', Order::STATUS_PENDING)->where('user_id', '!=', $request->user()->id)->exists();
        if ($taken) {
            throw ValidationException::withMessages(['subdomain' => 'Subdomain sudah dipakai, coba nama lain.']);
        }

        try {
            $order = $billing->createOrder($request->user(), $plan, $data['cycle'], $domain, $data['coupon'] ?? null);
        } catch (\DomainException $e) {
            throw ValidationException::withMessages(['coupon' => $e->getMessage()]);
        }

        return redirect()->route('client.invoices.show', $order->invoice)->with('success', 'Order dibuat. Silakan selesaikan pembayaran.');
    }
}
