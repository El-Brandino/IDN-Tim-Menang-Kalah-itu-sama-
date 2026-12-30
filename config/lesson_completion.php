<?php

return [
    'attestation_ttl_seconds' => (int) env('LESSON_COMPLETION_ATTESTATION_TTL', 1800),
    'per_minute' => (int) env('LESSON_COMPLETION_PER_MINUTE', 8),
    'require_verified_run' => (bool) env(
        'LESSON_COMPLETION_REQUIRE_VERIFIED_RUN',
        (bool) env('JUDGE0_ENABLED', false) && (bool) env('JUDGE0_VERIFIED', false),
    ),
];
