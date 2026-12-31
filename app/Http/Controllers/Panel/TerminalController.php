<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use App\Services\Provisioning\ProvisioningException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class TerminalController extends PanelController
{
    public function show(Service $service): Response
    {
        // Server sungguhan: buka Web Terminal (ttyd), login dengan akun Linux pelanggan.
        return $this->page('Terminal', $service, ['external' => $service->driver === 'server' ? [
            'url' => config('awanesia.terminal_url') ?: 'https://term.'.config('awanesia.domain'),
            'username' => $service->username,
            'password' => $service->password,
        ] : null]);
    }

    public function run(Request $request, Service $service): JsonResponse
    {
        $data = $request->validate(['command' => ['required', 'string', 'max:500'], 'cwd' => ['nullable', 'string', 'max:500']]);
        try {
            return response()->json($this->driver($service)->runCommand($service, $data['command'], $data['cwd'] ?? ''));
        } catch (ProvisioningException $e) {
            return response()->json(['output' => $e->getMessage(), 'cwd' => $data['cwd'] ?? '']);
        }
    }
}
