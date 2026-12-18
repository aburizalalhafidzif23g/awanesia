<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Service;
use App\Models\User;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PlanSeeder::class);
    }

    public function test_landing_menampilkan_paket(): void
    {
        $this->get('/')->assertOk()->assertInertia(fn ($page) => $page->component('Landing')->has('plans', 3));
    }

    public function test_tamu_diarahkan_ke_login_saat_order(): void
    {
        $this->get('/client/order?plan=bisnis')->assertRedirect('/login');
    }

    public function test_register_order_bayar_manual_lalu_panel_aktif(): void
    {
        $this->post('/register', [
            'name' => 'Sari Batik', 'email' => 'sari@example.com', 'phone' => '081234567890',
            'password' => 'rahasia123', 'password_confirmation' => 'rahasia123',
        ])->assertRedirect('/client');
        $user = User::where('email', 'sari@example.com')->firstOrFail();

        $plan = Plan::where('slug', 'bisnis')->first();
        $this->actingAs($user)->post('/client/order', ['plan_id' => $plan->id, 'cycle' => 'yearly', 'subdomain' => 'batiksari'])
            ->assertRedirect();

        $invoice = Invoice::firstOrFail();
        $this->assertSame(550000, $invoice->amount);
        $this->assertSame('unpaid', $invoice->status);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin)->post("/admin/invoices/{$invoice->id}/mark-paid")->assertRedirect();

        $service = Service::firstOrFail();
        $this->assertSame('active', $service->status);
        $this->assertSame('batiksari.awanesia.id', $service->domain);
        $this->assertTrue($service->expires_at->greaterThan(now()->addMonths(11)));

        $this->actingAs($user)->get("/panel/{$service->id}")->assertOk()->assertInertia(fn ($p) => $p->component('Panel/Overview'));
        $this->actingAs($user)->get("/panel/{$service->id}/files?path=public_html")->assertOk()
            ->assertInertia(fn ($p) => $p->where('items.0.name', 'index.html'));
    }

    public function test_subdomain_yang_sudah_dipakai_ditolak(): void
    {
        $plan = Plan::first();
        $a = User::factory()->create();
        $this->actingAs($a)->post('/client/order', ['plan_id' => $plan->id, 'cycle' => 'monthly', 'subdomain' => 'toko']);

        $b = User::factory()->create();
        $this->actingAs($b)->post('/client/order', ['plan_id' => $plan->id, 'cycle' => 'monthly', 'subdomain' => 'toko'])
            ->assertSessionHasErrors('subdomain');
        $this->actingAs($b)->post('/client/order', ['plan_id' => $plan->id, 'cycle' => 'monthly', 'subdomain' => 'admin'])
            ->assertSessionHasErrors('subdomain');
    }

    public function test_quote_endpoint(): void
    {
        $user = User::factory()->student()->create();
        $plan = Plan::where('slug', 'starter')->first();
        $this->actingAs($user)->postJson('/client/order/quote', ['plan_id' => $plan->id, 'cycle' => 'monthly'])
            ->assertOk()->assertJson(['base' => 25000, 'student_discount' => 5000, 'total' => 20000]);
    }

    public function test_pengguna_lain_tidak_bisa_akses_invoice_dan_panel(): void
    {
        $plan = Plan::first();
        $owner = User::factory()->create();
        $this->actingAs($owner)->post('/client/order', ['plan_id' => $plan->id, 'cycle' => 'monthly', 'subdomain' => 'milikku']);
        $invoice = Invoice::firstOrFail();
        app(\App\Services\Billing\BillingService::class)->markInvoicePaid($invoice, 'manual');
        $service = Service::firstOrFail();

        $other = User::factory()->create();
        $this->actingAs($other)->get("/client/invoices/{$invoice->id}")->assertNotFound();
        $this->actingAs($other)->get("/panel/{$service->id}")->assertNotFound();
    }

    public function test_pengajuan_mahasiswa_wajib_email_kampus(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post('/client/student', ['nim' => '2210631170001', 'campus' => 'UBP', 'campus_email' => 'a@gmail.com'])
            ->assertSessionHasErrors('campus_email');
        $this->actingAs($user)->post('/client/student', ['nim' => '2210631170001', 'campus' => 'UBP', 'campus_email' => 'a@mhs.ubpkarawang.ac.id'])
            ->assertSessionHasNoErrors();
        $this->assertSame('pending', $user->fresh()->student_status);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin)->post("/admin/users/{$user->id}/student", ['decision' => 'approved']);
        $this->assertTrue($user->fresh()->isVerifiedStudent());
    }

    public function test_pelanggan_tidak_bisa_buka_admin(): void
    {
        $this->actingAs(User::factory()->create())->get('/admin')->assertForbidden();
        $this->actingAs(User::factory()->admin()->create())->get('/admin')->assertOk();
    }
}
