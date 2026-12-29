<?php

namespace App\Models;

use Database\Factories\UserCourseProgressFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'course_id', 'last_lesson_id', 'status', 'progress_percentage', 'completed_at'])]
class UserCourseProgress extends Model
{
    /** @use HasFactory<UserCourseProgressFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['progress_percentage' => 'integer', 'completed_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function lastLesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class, 'last_lesson_id');
    }
}
