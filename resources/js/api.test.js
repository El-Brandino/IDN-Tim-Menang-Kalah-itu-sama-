import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, isAbortError, setUnauthorizedHandler } from './api.js';

function jsonResponse(status, body = null) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: vi.fn().mockResolvedValue(body),
    };
}

function abortError() {
    const error = new Error('The operation was aborted.');

    error.name = 'AbortError';

    return error;
}

describe('isAbortError', () => {
    it('recognizes AbortError and request_aborted shapes', () => {
        expect(isAbortError(abortError())).toBe(true);
        expect(isAbortError({ code: 'request_aborted' })).toBe(true);
    });

    it('rejects everything else', () => {
        expect(isAbortError(null)).toBe(false);
        expect(isAbortError(new Error('boom'))).toBe(false);
        expect(isAbortError({ code: 'network_error' })).toBe(false);
    });
});

describe('apiRequest', () => {
    let fetchMock;

    beforeEach(() => {
        document.cookie = 'XSRF-TOKEN=; max-age=0; path=/';
        fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        setUnauthorizedHandler(null);
        vi.unstubAllGlobals();
    });

    it('returns the JSON payload for a successful GET with the expected headers', async () => {
        fetchMock.mockResolvedValue(jsonResponse(200, { data: [1, 2] }));

        await expect(apiRequest('/api/courses')).resolves.toEqual({ data: [1, 2] });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [path, options] = fetchMock.mock.calls[0];

        expect(path).toBe('/api/courses');
        expect(options.credentials).toBe('same-origin');
        expect(options.headers).toMatchObject({
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
        });
        expect(options.headers['X-XSRF-TOKEN']).toBeUndefined();
        expect(options.headers['Content-Type']).toBeUndefined();
        expect(options.body).toBeUndefined();
    });

    it('returns null for 204 responses without parsing JSON', async () => {
        const response = jsonResponse(204);

        fetchMock.mockResolvedValue(response);

        await expect(apiRequest('/api/logout', { method: 'POST' })).resolves.toBeNull();
        expect(response.json).not.toHaveBeenCalled();
    });

    it('sends the CSRF header and JSON body for mutations', async () => {
        document.cookie = 'XSRF-TOKEN=token%3D1; path=/';
        fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));

        await apiRequest('/api/login', { method: 'POST', body: { email: 'ada@example.com' } });

        const [, options] = fetchMock.mock.calls[0];

        expect(options.headers['X-XSRF-TOKEN']).toBe('token=1');
        expect(options.headers['Content-Type']).toBe('application/json');
        expect(options.body).toBe(JSON.stringify({ email: 'ada@example.com' }));
    });

    it('normalizes network failures into a retryable ApiError with code network_error', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

        let caught = null;

        try {
            await apiRequest('/api/courses');
        } catch (error) {
            caught = error;
        }

        expect(caught).toBeInstanceOf(ApiError);
        expect(caught.message).toBe(
            'We could not reach the server. Check your connection and try again.',
        );
        expect(caught.status).toBe(0);
        expect(caught.code).toBe('network_error');
        expect(caught.retryable).toBe(true);
        expect(caught.errors).toEqual({});
    });

    it('rethrows abort errors without normalizing them', async () => {
        fetchMock.mockRejectedValue(abortError());

        let caught = null;

        try {
            await apiRequest('/api/courses', { signal: new AbortController().signal });
        } catch (error) {
            caught = error;
        }

        expect(caught).not.toBeInstanceOf(ApiError);
        expect(caught.name).toBe('AbortError');
    });

    it('exposes validation errors from 422 responses', async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(422, {
                message: 'The email field is required.',
                errors: { email: ['The email field is required.'] },
            }),
        );

        let caught = null;

        try {
            await apiRequest('/api/register', { method: 'POST', body: {} });
        } catch (error) {
            caught = error;
        }

        expect(caught).toBeInstanceOf(ApiError);
        expect(caught.status).toBe(422);
        expect(caught.message).toBe('The email field is required.');
        expect(caught.errors).toEqual({ email: ['The email field is required.'] });
    });

    it('calls the unauthorized handler when a request returns 401', async () => {
        const handler = vi.fn();

        setUnauthorizedHandler(handler);
        fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Unauthenticated.' }));

        let caught = null;

        try {
            await apiRequest('/api/user');
        } catch (error) {
            caught = error;
        }

        expect(caught).toBeInstanceOf(ApiError);
        expect(caught.status).toBe(401);
        expect(caught.message).toBe('Unauthenticated.');
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('refreshes the CSRF cookie and retries the mutation once on 419', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }))
            .mockImplementationOnce(async () => {
                document.cookie = 'XSRF-TOKEN=fresh%3Dtoken; path=/';

                return jsonResponse(204);
            })
            .mockResolvedValueOnce(jsonResponse(200, { saved: true }));

        await expect(
            apiRequest('/api/profile', { method: 'PATCH', body: { name: 'Ada' } }),
        ).resolves.toEqual({ saved: true });

        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(fetchMock.mock.calls[0][0]).toBe('/api/profile');
        expect(fetchMock.mock.calls[1][0]).toBe('/sanctum/csrf-cookie');
        expect(fetchMock.mock.calls[1][1].credentials).toBe('same-origin');
        expect(fetchMock.mock.calls[2][0]).toBe('/api/profile');
        expect(fetchMock.mock.calls[2][1].method).toBe('PATCH');
        expect(fetchMock.mock.calls[2][1].headers['X-XSRF-TOKEN']).toBe('fresh=token');
    });

    it('forwards the abort signal to the CSRF refresh request', async () => {
        const controller = new AbortController();

        fetchMock
            .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }))
            .mockImplementationOnce(async (_path, options) => {
                expect(options.signal).toBe(controller.signal);

                return jsonResponse(204);
            })
            .mockResolvedValueOnce(jsonResponse(200, { saved: true }));

        await expect(
            apiRequest('/api/profile', {
                method: 'PATCH',
                body: { name: 'Ada' },
                signal: controller.signal,
            }),
        ).resolves.toEqual({ saved: true });
    });

    it('throws a non-retryable csrf_expired error when the retried mutation still returns 419', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }))
            .mockResolvedValueOnce(jsonResponse(204))
            .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }));

        let caught = null;

        try {
            await apiRequest('/api/profile', { method: 'PATCH', body: { name: 'Ada' } });
        } catch (error) {
            caught = error;
        }

        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(caught).toBeInstanceOf(ApiError);
        expect(caught.status).toBe(419);
        expect(caught.code).toBe('csrf_expired');
        expect(caught.retryable).toBe(false);
        expect(caught.message).toBe('Your session expired. Refresh the page and try again.');
    });

    it('does not retry the mutation when the CSRF refresh itself fails', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }))
            .mockResolvedValueOnce(jsonResponse(500, { message: 'Server error' }));

        let caught = null;

        try {
            await apiRequest('/api/profile', { method: 'PATCH', body: { name: 'Ada' } });
        } catch (error) {
            caught = error;
        }

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(caught).toBeInstanceOf(ApiError);
        expect(caught.status).toBe(500);
        expect(caught.message).toBe('Could not start a secure session. Please try again.');
    });

    it('normalizes a network failure during the CSRF refresh', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }))
            .mockRejectedValueOnce(new TypeError('Failed to fetch'));

        let caught = null;

        try {
            await apiRequest('/api/profile', { method: 'PATCH', body: { name: 'Ada' } });
        } catch (error) {
            caught = error;
        }

        expect(caught).toBeInstanceOf(ApiError);
        expect(caught.code).toBe('network_error');
        expect(caught.retryable).toBe(true);
    });

    it('does not refresh the CSRF cookie for a 419 on a GET request', async () => {
        fetchMock.mockResolvedValue(jsonResponse(419, { message: 'Page expired.' }));

        let caught = null;

        try {
            await apiRequest('/api/courses');
        } catch (error) {
            caught = error;
        }

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(caught).toBeInstanceOf(ApiError);
        expect(caught.status).toBe(419);
        expect(caught.code).toBeNull();
        expect(caught.message).toBe('Page expired.');
    });
});
