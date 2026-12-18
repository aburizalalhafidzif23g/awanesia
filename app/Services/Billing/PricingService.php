<?php

namespace App\Services\Billing;

use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\Plan;
use App\Models\User;

/**
 * Satu-satunya tempat logika harga: harga mahasiswa, diskon tahunan, dan kupon.
 * Dipakai oleh checkout (preview & submit) supaya angka di UI = angka di invoice.
 */
class PricingService
{
    public const CYCLES = ['monthly' => 1, 'yearly' => 12];

    public function quote(Plan $plan, string $cycle, ?User $user = null, ?string $couponCode = null): Quote
    {
        $months = self::CYCLES[$cycle] ?? throw new \InvalidArgumentException("Siklus tagihan tidak dikenal: {$cycle}");
        $student = $user?->isVerifiedStudent() ?? false;

        $base = $plan->price_monthly * $months;
        $studentDiscount = $student ? ($plan->price_monthly - $plan->price_monthly_student) * $months : 0;

        $freeMonths = $cycle === 'yearly' ? (int) config('awanesia.yearly_free_months', 2) : 0;
        $cycleDiscount = ($student ? $plan->price_monthly_student : $plan->price_monthly) * $freeMonths;

        $subtotal = $base - $studentDiscount - $cycleDiscount;

        $coupon = null;
        $couponError = null;
        $couponDiscount = 0;
        if ($couponCode !== null && trim($couponCode) !== '') {
            $coupon = Coupon::where('code', strtoupper(trim($couponCode)))->first();
            $couponError = $this->validateCoupon($coupon, $plan, $cycle, $user, $subtotal);
            if ($couponError) {
                $coupon = null;
            } else {
                $couponDiscount = $coupon->discountFor($subtotal);
            }
        }

        return new Quote($plan, $cycle, $months, $base, $studentDiscount, $cycleDiscount, $couponDiscount, $coupon, $couponError);
    }

    /** Kembalikan pesan error (bahasa Indonesia) atau null kalau kupon sah. */
    public function validateCoupon(?Coupon $coupon, Plan $plan, string $cycle, ?User $user, int $subtotal): ?string
    {
        if (! $coupon || ! $coupon->is_active) {
            return 'Kode kupon tidak ditemukan.';
        }
        $now = now();
        if ($coupon->starts_at && $now->lt($coupon->starts_at)) {
            return 'Kupon belum berlaku.';
        }
        if ($coupon->ends_at && $now->gt($coupon->ends_at)) {
            return 'Kupon sudah kedaluwarsa.';
        }
        if ($coupon->max_uses !== null && $coupon->used_count >= $coupon->max_uses) {
            return 'Kuota kupon sudah habis.';
        }
        if (! empty($coupon->plan_ids) && ! in_array($plan->id, array_map('intval', $coupon->plan_ids), true)) {
            return 'Kupon tidak berlaku untuk paket ini.';
        }
        if ($coupon->billing_cycle && $coupon->billing_cycle !== $cycle) {
            return $coupon->billing_cycle === 'yearly' ? 'Kupon hanya untuk tagihan tahunan.' : 'Kupon hanya untuk tagihan bulanan.';
        }
        if ($subtotal < $coupon->min_amount) {
            return 'Belum memenuhi minimal transaksi kupon.';
        }
        if ($user) {
            if ($coupon->new_users_only && ! $user->isNewCustomer()) {
                return 'Kupon khusus pengguna baru.';
            }
            $used = CouponRedemption::where('coupon_id', $coupon->id)->where('user_id', $user->id)->count();
            if ($coupon->max_uses_per_user && $used >= $coupon->max_uses_per_user) {
                return 'Kamu sudah memakai kupon ini.';
            }
        }

        return null;
    }
}
