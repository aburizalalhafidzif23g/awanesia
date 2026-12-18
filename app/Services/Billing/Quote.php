<?php

namespace App\Services\Billing;

use App\Models\Coupon;
use App\Models\Plan;

/** Hasil perhitungan harga satu order. Semua nilai dalam Rupiah. */
final class Quote
{
    public function __construct(
        public readonly Plan $plan,
        public readonly string $cycle,
        public readonly int $months,
        public readonly int $base,            // harga normal x jumlah bulan
        public readonly int $studentDiscount, // selisih harga mahasiswa
        public readonly int $cycleDiscount,   // gratis N bulan untuk tahunan
        public readonly int $couponDiscount,
        public readonly ?Coupon $coupon = null,
        public readonly ?string $couponError = null,
    ) {}

    public function total(): int
    {
        return max(0, $this->base - $this->studentDiscount - $this->cycleDiscount - $this->couponDiscount);
    }

    public function toArray(): array
    {
        return [
            'plan_id' => $this->plan->id,
            'cycle' => $this->cycle,
            'months' => $this->months,
            'base' => $this->base,
            'student_discount' => $this->studentDiscount,
            'cycle_discount' => $this->cycleDiscount,
            'coupon_discount' => $this->couponDiscount,
            'coupon' => $this->coupon?->code,
            'coupon_error' => $this->couponError,
            'total' => $this->total(),
        ];
    }
}
