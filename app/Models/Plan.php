<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    protected $fillable = [
        'slug', 'name', 'tagline', 'type', 'price_monthly', 'price_monthly_student',
        'limits', 'specs', 'features', 'is_popular', 'is_active', 'badge', 'sort',
    ];

    protected function casts(): array
    {
        return [
            'limits' => 'array',
            'specs' => 'array',
            'features' => 'array',
            'is_popular' => 'boolean',
            'is_active' => 'boolean',
            'price_monthly' => 'integer',
            'price_monthly_student' => 'integer',
        ];
    }

    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }

    public function limit(string $key, mixed $default = null): mixed
    {
        return $this->limits[$key] ?? $default;
    }

    /** Bentuk data untuk kartu harga di frontend. */
    public function toPublicArray(): array
    {
        $free = (int) config('awanesia.yearly_free_months', 2);

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'tagline' => $this->tagline,
            'type' => $this->type,
            'badge' => $this->badge,
            'popular' => $this->is_popular,
            'monthly' => $this->price_monthly,
            'monthly_student' => $this->price_monthly_student,
            'yearly' => $this->price_monthly * (12 - $free),
            'yearly_student' => $this->price_monthly_student * (12 - $free),
            'specs' => $this->specs,
            'features' => $this->features,
            'limits' => $this->limits,
        ];
    }
}
