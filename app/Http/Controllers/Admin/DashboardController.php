<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'revenue_month' => (int) Invoice::where('status', 'paid')->where('paid_at', '>=', now()->startOfMonth())->sum('amount'),
                'revenue_total' => (int) Invoice::where('status', 'paid')->sum('amount'),
                'customers' => User::where('role', 'customer')->count(),
                'active_services' => Service::where('status', 'active')->count(),
                'pending_orders' => Order::where('status', 'pending')->count(),
                'pending_students' => User::where('student_status', 'pending')->count(),
                'unpaid_invoices' => Invoice::where('status', 'unpaid')->count(),
            ],
            'recentOrders' => Order::with('user:id,name', 'plan:id,name')->latest()->limit(8)->get()
                ->map(fn (Order $o) => ['id' => $o->id, 'number' => $o->number, 'user' => $o->user->name, 'plan' => $o->plan->name, 'total' => $o->total, 'status' => $o->status, 'created_at' => $o->created_at->toIso8601String()]),
        ]);
    }
}
