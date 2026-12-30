import { describe, expect, it } from 'vitest';
import {
    EXECUTION_STATUS_LABELS,
    executionStatusLabel,
    executionTone,
    isRunnerErrorCode,
} from './execution.js';

const runnerCodes = [
    'runner_unavailable',
    'runner_unverified',
    'runner_disabled',
    'runner_timeout',
    'runner_connection_failure',
    'runner_authentication_failure',
    'runner_provider_error',
    'runner_protocol_error',
    'runner_submission_failure',
    'runner_poll_failure',
    'runner_token_missing',
    'runner_unexpected_response',
    'runner_poll_timeout',
    'challenge_language_unsupported',
    'challenge_not_configured',
];

describe('isRunnerErrorCode', () => {
    it.each(runnerCodes)('treats %s as a runner/configuration issue', (code) => {
        expect(isRunnerErrorCode(code)).toBe(true);
    });

    it.each([null, undefined, '', 'runtime_error', 'wrong_answer', 'time_limit', 'network_error'])(
        'does not classify %s as a runner issue',
        (code) => {
            expect(isRunnerErrorCode(code)).toBe(false);
        },
    );
});

describe('executionStatusLabel', () => {
    it('has a specific label for every runner code', () => {
        runnerCodes.forEach((code) => {
            expect(EXECUTION_STATUS_LABELS[code]).toBeTruthy();
        });
    });

    it('labels runner and transport failures introduced by the reliability pass', () => {
        expect(executionStatusLabel('runner_submission_failure')).toBe(
            'Runner could not start the submission',
        );
        expect(executionStatusLabel('runner_poll_failure')).toBe(
            'Runner could not read the result',
        );
        expect(executionStatusLabel('runner_disabled')).toBe('Code execution is disabled');
        expect(executionStatusLabel('memory_limit')).toBe('Memory limit exceeded');
        expect(executionStatusLabel('output_limit')).toBe('Output limit exceeded');
        expect(executionStatusLabel('network_error')).toBe('Connection failed');
        expect(executionStatusLabel('csrf_expired')).toBe('Session expired');
    });

    it('falls back for unknown or missing statuses', () => {
        expect(executionStatusLabel('something_new')).toBe('Execution finished');
        expect(executionStatusLabel('something_new', 'Fallback')).toBe('Fallback');
        expect(executionStatusLabel(null, 'Fallback')).toBe('Fallback');
    });
});

describe('executionTone', () => {
    it('maps statuses to design-system tones', () => {
        expect(executionTone('accepted')).toBe('success');
        expect(executionTone('running')).toBe('info');
        expect(executionTone('runner_provider_error')).toBe('warning');
        expect(executionTone('challenge_not_configured')).toBe('warning');
        expect(executionTone('wrong_answer')).toBe('error');
        expect(executionTone('runtime_error')).toBe('error');
        expect(executionTone(null)).toBe('neutral');
    });
});
