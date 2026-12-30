<?php

namespace App\Models;

use Database\Factories\ChallengeTestCaseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['challenge_id', 'input_data', 'expected_output', 'is_hidden', 'order_number'])]
class ChallengeTestCase extends Model
{
    /** @use HasFactory<ChallengeTestCaseFactory> */
    use HasFactory;

    protected $hidden = ['input_data', 'expected_output'];

    protected function casts(): array
    {
        return ['is_hidden' => 'boolean'];
    }

    public function challenge(): BelongsTo
    {
        return $this->belongsTo(Challenge::class);
    }
}
