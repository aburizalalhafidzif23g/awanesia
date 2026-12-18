<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Service;
use App\Models\User;
use App\Services\Billing\BillingService;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MidtransWebhookTest extends TestCase
{
    use RefreshDatabase;

    private Invoice $invoice;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.midtrans.server_key' => 'SB-Mid-server-test', 'services.midtrans.client_key' => 'SB-Mid-client-test']);
        $this->seed(PlanSeeder::class);
        $order = app(BillingService::class)->createOrder(User::factory()->create(), Plan::first(), 'monthly', 'webhook.awanesia.id');
        $this->invoice = $order->invoice;
    }

    private function payload(array $override = []): array
    {
        $p = array_merge([
            'order_id' => $this->invoice->number.'-120000ab',
            'status_code' => '200',
            'gross_amount' => $this->invoice->amount.'.00',
            'transaction_status' => 'settlement',
            'payment_type' => 'qris',
            'fraud_status' => 'accept',
        ], $override);
        $p['signature_key'] ??= hash('sha512', $p['order_id'].$p['status_code'].$p['gross_amount'].'SB-Mid-server-test');

        return $p;
    }

    public function test_signature_salah_ditolak(): void
    {
        $this->postJson('/webhooks/midtrans', $this->payload(['signature_key' => 'palsu']))->assertForbidden();
        $this->assertSame('unpaid', $this->invoice->fresh()->status);
    }

    public function test_settlement_melunasi_invoice_dan_idempotent(): void
    {
        $this->postJson('/webhooks/midtrans', $this->payload())->assertOk()->assertJson(['status' => 'paid']);
        $this->postJson('/webhooks/midtrans', $this->payload())->assertOk();

        $invoice = $this->invoice->fresh();
        $this->assertSame('paid', $invoice->status);
        $this->assertSame('midtrans:qris', $invoice->payment_method);
        $this->assertSame(1, Service::count());
        $this->assertSame('active', Service::first()->status);
    }

    public function test_pending_tidak_melunasi(): void
    {
        $this->postJson('/webhooks/midtrans', $this->payload(['transaction_status' => 'pending', 'status_code' => '201']))->assertOk();
        $this->assertSame('unpaid', $this->invoice->fresh()->status);
    }

    public function test_nominal_tidak_cocok_tidak_melunasi(): void
    {
        $this->postJson('/webhooks/midtrans', $this->payload(['gross_amount' => '1000.00']))->assertOk()->assertJson(['status' => 'amount_mismatch']);
        $this->assertSame('unpaid', $this->invoice->fresh()->status);
    }

    public function test_membuat_snap_token(): void
    {
        Http::fake(['app.sandbox.midtrans.com/*' => Http::response(['token' => 'snap-abc', 'redirect_url' => 'https://x'], 201)]);
        $this->actingAs($this->invoice->user)->postJson("/client/invoices/{$this->invoice->id}/pay")
            ->assertOk()->assertJson(['token' => 'snap-abc']);

        Http::assertSent(fn ($req) => $req['transaction_details']['gross_amount'] === $this->invoice->amount
            && str_starts_with($req['transaction_details']['order_id'], $this->invoice->number.'-'));
        $this->assertSame('snap-abc', $this->invoice->fresh()->snap_token);
    }
}
