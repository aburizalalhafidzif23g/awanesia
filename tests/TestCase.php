<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\File;

abstract class TestCase extends BaseTestCase
{
    protected string $hostingRoot;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        // Sandbox FakeDriver terpisah per test.
        $this->hostingRoot = sys_get_temp_dir().'/awanesia-test-'.uniqid();
        config(['awanesia.provisioning.drivers.fake.root' => $this->hostingRoot]);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->hostingRoot);
        parent::tearDown();
    }
}
