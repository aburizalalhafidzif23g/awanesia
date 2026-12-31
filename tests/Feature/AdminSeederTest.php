<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeding_ulang_tidak_menimpa_password_admin(): void
    {
        config(['awanesia.admin' => ['email' => 'a@x.id', 'password' => 'password-awal-1']]);
        (new DatabaseSeeder)->setContainer($this->app)->run();
        User::where('email', 'a@x.id')->first()->update(['password' => 'sudah-diganti-1']);
        (new DatabaseSeeder)->setContainer($this->app)->run();
        $this->assertTrue(Hash::check('sudah-diganti-1', User::where('email', 'a@x.id')->first()->password));
    }

    public function test_produksi_menolak_password_contoh(): void
    {
        config(['awanesia.admin' => ['email' => 'a@x.id', 'password' => 'ganti-password-ini']]);
        $this->app->detectEnvironment(fn () => 'production');
        $this->expectException(\RuntimeException::class);
        (new DatabaseSeeder)->setContainer($this->app)->run();
    }
}
