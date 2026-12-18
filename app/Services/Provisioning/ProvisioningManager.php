<?php

namespace App\Services\Provisioning;

use App\Models\Service;
use Illuminate\Contracts\Container\Container;

/** Memilih driver per layanan (kolom services.driver) dengan default dari config. */
class ProvisioningManager
{
    /** @var array<string, ProvisioningDriver> */
    private array $resolved = [];

    public function __construct(private Container $app) {}

    public function defaultDriverName(): string
    {
        return config('awanesia.provisioning.driver', 'fake');
    }

    public function driver(?string $name = null): ProvisioningDriver
    {
        $name ??= $this->defaultDriverName();

        return $this->resolved[$name] ??= $this->make($name);
    }

    public function for(Service $service): ProvisioningDriver
    {
        return $this->driver($service->driver ?: null);
    }

    private function make(string $name): ProvisioningDriver
    {
        $config = config("awanesia.provisioning.drivers.{$name}");
        if (! $config || empty($config['class'])) {
            throw new \InvalidArgumentException("Driver provisioning [{$name}] belum dikonfigurasi.");
        }

        return $this->app->make($config['class'], ['config' => $config]);
    }
}
