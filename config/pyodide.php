<?php

return [
    'enabled' => (bool) env('PYODIDE_ENABLED', true),
    'index_url' => env('PYODIDE_INDEX_URL', 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/'),
    'timeout_seconds' => (int) env('PYODIDE_TIMEOUT_SECONDS', 5),
    'max_output_chars' => (int) env('PYODIDE_MAX_OUTPUT_CHARS', 2000),
];
