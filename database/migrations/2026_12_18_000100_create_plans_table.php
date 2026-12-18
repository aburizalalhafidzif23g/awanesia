<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('tagline')->nullable();
            $table->string('type', 20)->default('shared'); // shared | vps
            // Harga dalam Rupiah per bulan (integer, tanpa desimal).
            $table->unsignedInteger('price_monthly');
            $table->unsignedInteger('price_monthly_student');
            // Batas sumber daya, dipakai provisioning & panel (disk_mb, domains, databases, ftp_accounts, ...)
            $table->json('limits');
            // Spesifikasi ringkas untuk kartu harga: [{icon, label}]
            $table->json('specs');
            $table->json('features');
            $table->boolean('is_popular')->default(false);
            $table->boolean('is_active')->default(true);
            $table->string('badge')->nullable();
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plans');
    }
};
