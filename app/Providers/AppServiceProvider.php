<?php

namespace App\Providers;

use App\Services\Provisioning\ProvisioningManager;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(ProvisioningManager::class);
    }

    public function boot(): void
    {
        //
    }
}
