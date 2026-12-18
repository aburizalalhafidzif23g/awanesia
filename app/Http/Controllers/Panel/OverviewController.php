<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use Inertia\Response;

class OverviewController extends PanelController
{
    public function show(Service $service): Response
    {
        $d = $this->driver($service);

        return $this->page('Overview', $service, [
            'usage' => $d->usage($service),
            'counts' => [
                'databases' => count($d->listDatabases($service)),
                'domains' => count($d->listDomains($service)),
                'ftp' => count($d->listFtpAccounts($service)),
                'backups' => count($d->listBackups($service)),
            ],
            'credentials' => [
                'host' => $service->domain,
                'username' => $service->username,
                'password' => $service->password,
            ],
        ]);
    }
}
