<?php

namespace App\Services\Provisioning;

use App\Models\Order;
use App\Models\Service;
use App\Models\ServiceDomain;
use Illuminate\Database\UniqueConstraintViolationException;

/** Satu-satunya tempat yang memutuskan siapa boleh memakai domain apa. */
class DomainRegistry
{
    /** Akhiran publik .id yang tidak boleh diklaim sebagai domain sendiri. */
    private const PUBLIC_SUFFIX = '/^(ac|biz|co|desa|go|mil|my|net|or|ponpes|sch|web)\.id$/';

    /** Subdomain platform untuk pesanan baru, mis. "toko" → toko.awanesia.my.id. */
    public function subdomainAvailable(string $label, int $userId): bool
    {
        $domain = $label.'.'.$this->platform();

        return ! in_array($label, config('awanesia.reserved_subdomains'), true)
            && ! Service::where('domain', $domain)->exists()
            && ! ServiceDomain::where('domain', $domain)->exists()
            && ! Order::where('domain', $domain)->where('status', Order::STATUS_PENDING)->where('user_id', '!=', $userId)->exists();
    }

    /** Daftarkan domain tambahan untuk layanan, atau tolak dengan pesan ramah-pengguna. */
    public function claim(Service $service, string $domain, string $type): ServiceDomain
    {
        $own = $service->domains()->pluck('domain')->push($service->domain);
        if ($own->contains($domain)) {
            throw new ProvisioningException('Domain sudah terdaftar.');
        }
        if ($type === 'subdomain') {
            if (! $own->contains(fn ($d) => $this->within($domain, $d))) {
                throw new ProvisioningException("Subdomain harus di bawah domain Anda, contoh: blog.{$service->domain}.");
            }
        } elseif ($this->within($domain, $this->platform()) || $this->within($this->platform(), $domain) || preg_match(self::PUBLIC_SUFFIX, $domain)) {
            throw new ProvisioningException('Domain ini tidak bisa dipakai. Masukkan domain milik Anda sendiri.');
        }

        // Domain orang lain tidak boleh "dibajak" lewat subdomain atau domain induknya.
        $parents = [];
        for ($d = $domain; str_contains($d, '.'); $d = substr($d, strpos($d, '.') + 1)) {
            $parents[] = $d;
        }
        $conflict = ServiceDomain::where('service_id', '!=', $service->id)
            ->where(fn ($q) => $q->whereIn('domain', $parents)->orWhere('domain', 'like', '%.'.$domain))
            ->exists();
        if ($conflict) {
            throw new ProvisioningException('Domain sudah dipakai layanan lain.');
        }

        try {
            return $service->domains()->create([
                'domain' => $domain, 'type' => $type,
                'document_root' => 'public_html/'.str_replace('.', '-', $domain),
            ]);
        } catch (UniqueConstraintViolationException) {
            throw new ProvisioningException('Domain sudah dipakai layanan lain.');
        }
    }

    private function platform(): string
    {
        return strtolower(config('awanesia.domain'));
    }

    private function within(string $child, string $parent): bool
    {
        return $child === $parent || str_ends_with($child, '.'.$parent);
    }
}
