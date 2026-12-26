<?php

namespace App\Services;

use RuntimeException;

class RunnerException extends RuntimeException
{
    public function __construct(
        public readonly string $errorCode,
        string $message,
        public readonly string $executionStatus = 'runner_provider_error',
        public readonly int $httpStatus = 503,
        public readonly bool $retryable = true,
    ) {
        parent::__construct($message);
    }
}
