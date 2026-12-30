/**
 * Shared execution status labels and runner error classification.
 * Codes mirror App\Services\ChallengeRunnerService and RunnerException.
 */
export const EXECUTION_STATUS_LABELS = Object.freeze({
    running: 'Running tests',
    accepted: 'Accepted',
    wrong_answer: 'Wrong answer',
    runtime_error: 'Runtime error',
    time_limit: 'Execution timed out',
    memory_limit: 'Memory limit exceeded',
    output_limit: 'Output limit exceeded',
    compile_error: 'Compile error',
    runner_unavailable: 'Runner unavailable',
    runner_unverified: 'Runner unavailable',
    runner_disabled: 'Code execution is disabled',
    runner_timeout: 'Runner timed out',
    runner_connection_failure: 'Runner unavailable',
    runner_authentication_failure: 'Runner credentials need attention',
    runner_provider_error: 'Runner unavailable',
    runner_protocol_error: 'Runner returned an unexpected response',
    runner_submission_failure: 'Runner could not start the submission',
    runner_poll_failure: 'Runner could not read the result',
    runner_token_missing: 'Runner did not accept the submission',
    runner_unexpected_response: 'Runner returned an unexpected response',
    runner_poll_timeout: 'Runner timed out',
    challenge_language_unsupported: 'Language is not supported by the runner',
    challenge_not_configured: 'Challenge is not configured for execution',
    network_error: 'Connection failed',
    csrf_expired: 'Session expired',
    too_many_attempts: 'Too many attempts',
    pyodide_unavailable: 'Python runtime unavailable',
});

const RUNNER_CONFIGURATION_CODES = new Set([
    'challenge_language_unsupported',
    'challenge_not_configured',
]);

/**
 * Runner/provider/configuration failures are not learner code errors.
 *
 * @param {unknown} code
 * @returns {boolean}
 */
export function isRunnerErrorCode(code) {
    return (
        typeof code === 'string' &&
        (code.startsWith('runner_') || RUNNER_CONFIGURATION_CODES.has(code))
    );
}

/**
 * @param {string | null | undefined} status
 * @param {string} [fallback]
 * @returns {string}
 */
export function executionStatusLabel(status, fallback = 'Execution finished') {
    if (!status) {
        return fallback;
    }

    return EXECUTION_STATUS_LABELS[status] ?? fallback;
}

/**
 * @param {string | null | undefined} status
 * @returns {'neutral' | 'info' | 'success' | 'warning' | 'error'}
 */
export function executionTone(status) {
    if (!status) {
        return 'neutral';
    }

    if (status === 'accepted') {
        return 'success';
    }

    if (status === 'running') {
        return 'info';
    }

    if (isRunnerErrorCode(status)) {
        return 'warning';
    }

    return 'error';
}
