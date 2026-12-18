<?php

namespace App\Http\Controllers;

use App\Services\Payment\MidtransGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WebhookController extends Controller
{
    /** Set URL ini di Dashboard Midtrans → Settings → Payment → Notification URL. */
    public function midtrans(Request $request, MidtransGateway $midtrans): JsonResponse
    {
        $payload = $request->all();
        if (! $midtrans->enabled() || ! $midtrans->verifySignature($payload)) {
            Log::warning('Midtrans webhook ditolak (signature)', ['order_id' => $payload['order_id'] ?? null]);

            return response()->json(['message' => 'invalid signature'], 403);
        }

        return response()->json(['status' => $midtrans->handleNotification($payload)]);
    }
}
