<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Layanan hosting/VPS milik pelanggan.
        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained();
            $table->string('domain')->unique(); // subdomain.awanesia.id atau domain sendiri
            $table->string('username', 32)->unique();
            $table->text('password')->nullable(); // terenkripsi (cast encrypted)
            $table->string('billing_cycle', 10); // monthly | yearly
            $table->string('status', 20)->default('pending'); // pending | active | suspended | terminated
            $table->string('driver', 30)->default('fake');
            $table->string('provider_ref')->nullable(); // id akun di server sungguhan
            $table->timestamp('activated_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('number', 32)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained();
            $table->foreignId('service_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('coupon_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 10)->default('new'); // new | renew
            $table->string('billing_cycle', 10);
            $table->string('domain');
            $table->unsignedInteger('base_amount'); // harga normal periode
            $table->unsignedInteger('student_discount')->default(0);
            $table->unsignedInteger('cycle_discount')->default(0); // gratis 2 bulan tahunan
            $table->unsignedInteger('coupon_discount')->default(0);
            $table->unsignedInteger('total');
            $table->string('status', 20)->default('pending'); // pending | paid | cancelled
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('number', 32)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('amount');
            $table->string('status', 20)->default('unpaid'); // unpaid | paid | void
            $table->string('payment_method', 30)->nullable(); // midtrans:qris, manual, ...
            $table->string('payment_ref')->nullable();
            $table->string('snap_token')->nullable();
            $table->json('payment_payload')->nullable();
            $table->timestamp('due_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('coupon_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('amount');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupon_redemptions');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('services');
    }
};
