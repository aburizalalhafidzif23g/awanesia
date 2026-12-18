<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PlanController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Plans', [
            'plans' => Plan::orderBy('sort')->withCount('services')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Plan::create($this->validated($request));

        return back()->with('success', 'Paket dibuat.');
    }

    public function update(Request $request, Plan $plan): RedirectResponse
    {
        $plan->update($this->validated($request, $plan));

        return back()->with('success', 'Paket diperbarui.');
    }

    public function destroy(Plan $plan): RedirectResponse
    {
        if ($plan->services()->exists()) {
            $plan->update(['is_active' => false]);

            return back()->with('success', 'Paket masih dipakai pelanggan, jadi hanya dinonaktifkan.');
        }
        $plan->delete();

        return back()->with('success', 'Paket dihapus.');
    }

    private function validated(Request $request, ?Plan $plan = null): array
    {
        $data = $request->validate([
            'slug' => ['required', 'alpha_dash', 'max:40', Rule::unique('plans', 'slug')->ignore($plan)],
            'name' => ['required', 'string', 'max:80'],
            'tagline' => ['nullable', 'string', 'max:200'],
            'type' => ['required', 'in:shared,vps'],
            'price_monthly' => ['required', 'integer', 'min:0'],
            'price_monthly_student' => ['required', 'integer', 'min:0', 'lte:price_monthly'],
            'limits' => ['required', 'array'],
            'limits.*' => ['nullable', 'integer'],
            'specs' => ['array'],
            'specs.*.icon' => ['required', 'string', 'max:20'],
            'specs.*.label' => ['required', 'string', 'max:40'],
            'features' => ['array'],
            'features.*' => ['string', 'max:80'],
            'is_popular' => ['boolean'],
            'is_active' => ['boolean'],
            'badge' => ['nullable', 'string', 'max:30'],
            'sort' => ['integer', 'min:0'],
        ], ['price_monthly_student.lte' => 'Harga mahasiswa tidak boleh lebih mahal dari harga umum.']);

        return $data + ['specs' => [], 'features' => []];
    }
}
