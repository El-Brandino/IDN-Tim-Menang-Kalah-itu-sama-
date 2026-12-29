<?php

return [
    'url' => env('JUDGE0_API_URL', 'https://ce.judge0.com'),
    'api_key' => env('JUDGE0_API_KEY'),
    'api_host' => env('JUDGE0_API_HOST'),
    'rapidapi_key' => env('JUDGE0_RAPIDAPI_KEY'),
    'python_language_id' => (int) env('JUDGE0_PYTHON_LANGUAGE_ID', 71),
    'languages' => [
        'python' => (int) env('JUDGE0_PYTHON_LANGUAGE_ID', 71),
        'javascript' => (int) env('JUDGE0_JAVASCRIPT_LANGUAGE_ID', 63),
    ],
    'enabled' => (bool) env('JUDGE0_ENABLED', false),
    'verified' => (bool) env('JUDGE0_VERIFIED', false),
    'connect_timeout' => (int) env('JUDGE0_CONNECT_TIMEOUT', 3),
    'submission_timeout' => (int) env('JUDGE0_SUBMISSION_TIMEOUT', 8),
    'poll_timeout' => (int) env('JUDGE0_POLL_TIMEOUT', 4),
    'total_execution_timeout' => (int) env('JUDGE0_TOTAL_EXECUTION_TIMEOUT', 20),
    'cpu_time_limit' => (float) env('JUDGE0_CPU_TIME_LIMIT', 2),
    'wall_time_limit' => (float) env('JUDGE0_WALL_TIME_LIMIT', 5),
    'memory_limit' => (int) env('JUDGE0_MEMORY_LIMIT', 128000),
    'max_file_size' => (int) env('JUDGE0_MAX_FILE_SIZE', 1024),
    'max_output_chars' => (int) env('JUDGE0_MAX_OUTPUT_CHARS', 2000),
    'poll_attempts' => (int) env('JUDGE0_POLL_ATTEMPTS', 80),
    'poll_interval_microseconds' => (int) env('JUDGE0_POLL_INTERVAL_MICROSECONDS', 250000),
];
