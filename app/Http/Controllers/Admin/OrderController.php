<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\Billing\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status');
        $orders = Order::with('user:id,name,email', 'plan:id,name', 'coupon:id,code', 'invoice')
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()->paginate(20)->withQueryString();

        return Inertia::render('Admin/Orders', [
            'orders' => $orders->through(fn (Order $o) => [
                'id' => $o->id, 'number' => $o->number, 'type' => $o->type, 'domain' => $o->domain,
                'user' => $o->user->only('name', 'email'), 'plan' => $o->plan->name, 'cycle' => $o->billing_cycle,
                'base_amount' => $o->base_amount, 'discount' => $o->student_discount + $o->cycle_discount + $o->coupon_discount,
                'coupon' => $o->coupon?->code, 'total' => $o->total, 'status' => $o->status,
                'invoice_id' => $o->invoice?->id, 'invoice_status' => $o->invoice?->status,
                'created_at' => $o->created_at->toIso8601String(),
            ]),
            'filters' => ['status' => $status],
        ]);
    }

    public function cancel(Order $order, BillingService $billing): RedirectResponse
    {
        if ($order->status !== Order::STATUS_PENDING) {
            return back()->with('error', 'Hanya order pending yang bisa dibatalkan.');
        }
        $billing->cancelOrder($order);

        return back()->with('success', "Order {$order->number} dibatalkan.");
    }
}
