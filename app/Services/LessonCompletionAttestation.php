<?php

namespace App\Services;

use App\Models\Lesson;
use App\Models\User;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use JsonException;

/**
 * Issues and checks the signed token that must accompany a lesson completion.
 *
 * Lesson output is verified in the browser, so the server cannot re-run the
 * check itself. Binding each completion to a token the server handed out with
 * the lesson page means a completion cannot be posted without first loading
 * that lesson as that user, and a token is useless once it expires.
 */
class LessonCompletionAttestation
{
    public function issue(User $user, Lesson $lesson): string
    {
        return Crypt::encryptString(json_encode([
            'user_id' => $user->getKey(),
            'lesson_id' => $lesson->getKey(),
            'issued_at' => now()->getTimestamp(),
        ], JSON_THROW_ON_ERROR));
    }

    public function validate(User $user, Lesson $lesson, ?string $token): bool
    {
        if ($token === null || $token === '') {
            return false;
        }

        try {
            $payload = json_decode(Crypt::decryptString($token), true, 512, JSON_THROW_ON_ERROR);
        } catch (DecryptException|JsonException) {
            return false;
        }

        if (! is_array($payload)) {
            return false;
        }

        $userId = $payload['user_id'] ?? null;
        $lessonId = $payload['lesson_id'] ?? null;
        $issuedAt = $payload['issued_at'] ?? null;

        if (! is_int($userId) || ! is_int($lessonId) || ! is_int($issuedAt)) {
            return false;
        }

        if ($userId !== (int) $user->getKey() || $lessonId !== (int) $lesson->getKey()) {
            return false;
        }

        return now()->getTimestamp() - $issuedAt <= (int) config('lesson_completion.attestation_ttl_seconds');
    }
}
