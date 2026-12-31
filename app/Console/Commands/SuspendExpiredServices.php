<?php

namespace App\Console\Commands;

use App\Models\Service;
use App\Services\Provisioning\ProvisioningManager;
use Illuminate\Console\Command;

class SuspendExpiredServices extends Command
{
    protected $signature = 'services:suspend-expired';

    protected $description = 'Tangguhkan layanan aktif yang masa berlakunya sudah habis';

    public function handle(ProvisioningManager $provisioning): int
    {
        $failed = 0;
        Service::where('status', Service::STATUS_ACTIVE)->where('expires_at', '<=', now())->with('plan')
            ->each(function (Service $service) use ($provisioning, &$failed) {
                try {
                    $provisioning->for($service)->suspendAccount($service);
                    $service->update(['status' => Service::STATUS_SUSPENDED]);
                    $this->info("{$service->domain} ditangguhkan.");
                } catch (\Throwable $e) {
                    // Satu layanan gagal tidak menghentikan yang lain; dicoba lagi di jadwal berikutnya.
                    report($e);
                    $failed++;
                }
            });

        return $failed ? self::FAILURE : self::SUCCESS;
    }
}
