<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Domain yang dipakai sebuah layanan. Kolom `domain` unik di seluruh platform. */
class ServiceDomain extends Model
{
    protected $fillable = ['service_id', 'domain', 'type', 'document_root'];

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }
}
