<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Daftar resmi pemilik domain. Unik di seluruh platform, jadi satu domain
        // tidak bisa dipakai dua layanan walaupun dua request datang bersamaan.
        Schema::create('service_domains', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->string('domain')->unique();
            $table->string('type', 20); // primary | addon | subdomain
            $table->string('document_root');
            $table->timestamps();
        });

        // Layanan lama: domain utamanya ikut didaftarkan.
        DB::table('services')->orderBy('id')->each(fn ($s) => DB::table('service_domains')->insert([
            'service_id' => $s->id, 'domain' => $s->domain, 'type' => 'primary',
            'document_root' => 'public_html', 'created_at' => now(), 'updated_at' => now(),
        ]));
    }

    public function down(): void
    {
        Schema::dropIfExists('service_domains');
    }
};
