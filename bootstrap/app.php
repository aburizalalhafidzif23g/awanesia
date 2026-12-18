<?php

use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureServiceAccess;
use App\Http\Middleware\HandleInertiaRequests;
use App\Services\Provisioning\ProvisioningException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [HandleInertiaRequests::class]);
        // Percayai proxy (Cloudflare Tunnel/ngrok/load balancer) supaya HTTPS & host terdeteksi benar.
        $middleware->trustProxies(at: '*');
        $middleware->alias([
            'admin' => EnsureAdmin::class,
            'service.access' => EnsureServiceAccess::class,
        ]);
        // Webhook dari Midtrans tidak membawa token CSRF (diverifikasi via signature).
        $middleware->validateCsrfTokens(except: ['webhooks/midtrans']);
        $middleware->redirectGuestsTo('/login');
        $middleware->redirectUsersTo(fn (Request $r) => $r->user()?->isAdmin() ? '/admin' : '/client');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        // Error dari driver server → kembali dengan pesan ramah.
        $exceptions->render(function (ProvisioningException $e, Request $request) {
            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json(['message' => $e->getMessage()], 422);
            }

            return back()->with('error', $e->getMessage());
        });
    })->create();
