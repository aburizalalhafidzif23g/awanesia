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
        return $this->page('Terminal', $service);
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
