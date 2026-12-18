<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Coupon extends Model
{
    public const TYPE_PERCENT = 'percent';
    public const TYPE_FIXED = 'fixed';

    protected $fillable = [
        'code', 'description', 'type', 'value', 'max_discount', 'min_amount', 'starts_at', 'ends_at',
        'max_uses', 'max_uses_per_user', 'used_count', 'plan_ids', 'billing_cycle', 'new_users_only', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'plan_ids' => 'array',
            'new_users_only' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function setCodeAttribute(string $value): void
    {
        $this->attributes['code'] = strtoupper(trim($value));
    }

    public function redemptions(): HasMany
    {
        return $this->hasMany(CouponRedemption::class);
    }

    /** Hitung potongan untuk subtotal tertentu (Rupiah). */
    public function discountFor(int $subtotal): int
    {
        $discount = $this->type === self::TYPE_PERCENT
            ? intdiv($subtotal * min(100, $this->value), 100)
            : $this->value;

        if ($this->type === self::TYPE_PERCENT && $this->max_discount) {
            $discount = min($discount, $this->max_discount);
        }

        return max(0, min($discount, $subtotal));
    }
}
