<?php

namespace App\Http\Controllers;

use App\Models\Plan;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('Landing', [
            'plans' => Plan::where('is_active', true)->orderBy('sort')->get()->map->toPublicArray(),
        ]);
    }
}
