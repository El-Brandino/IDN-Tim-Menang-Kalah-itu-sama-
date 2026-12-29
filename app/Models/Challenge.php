<?php

namespace App\Models;

use Database\Factories\ChallengeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['lesson_id', 'slug', 'title', 'instructions', 'language', 'starter_code', 'xp_reward', 'difficulty', 'is_published', 'hints', 'game_config'])]
class Challenge extends Model
{
    /** @use HasFactory<ChallengeFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['xp_reward' => 'integer', 'is_published' => 'boolean', 'hints' => 'array', 'game_config' => 'array'];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    public function testCases(): HasMany
    {
        return $this->hasMany(ChallengeTestCase::class)->orderBy('order_number');
    }

    public function userProgress(): HasMany
    {
        return $this->hasMany(UserChallengeProgress::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }
}
