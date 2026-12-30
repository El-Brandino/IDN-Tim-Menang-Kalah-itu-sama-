const NETWORK_ERROR_MESSAGE = 'We could not reach the server. Check your connection and try again.';
const SESSION_EXPIRED_MESSAGE = 'Your session expired. Refresh the page and try again.';

export class ApiError extends Error {
    constructor(message, status = 0, errors = {}, payload = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
        this.code = payload.error_code ?? null;
        this.retryable = payload.retryable === true;
        this.payload = payload;
    }
}

/**
 * @param {unknown} error
 * @returns {boolean}
 */
export function isAbortError(error) {
    return (
        typeof error === 'object' &&
        error !== null &&
        ('name' in error && error.name === 'AbortError' ||
            'code' in error && error.code === 'request_aborted')
    );
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

function csrfCookie() {
    const cookie = document.cookie.split('; ').find((value) => value.startsWith('XSRF-TOKEN='));

    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : null;
}

async function refreshCsrfCookie(signal) {
    let response;

    try {
        response = await fetch('/sanctum/csrf-cookie', {
            credentials: 'same-origin',
            headers: { Accept: 'application/json' },
            signal,
        });
    } catch (error) {
        if (isAbortError(error)) {
            throw error;
        }

        throw new ApiError(NETWORK_ERROR_MESSAGE, 0, {}, {
            error_code: 'network_error',
            retryable: true,
        });
    }

    if (!response.ok) {
        throw new ApiError('Could not start a secure session. Please try again.', response.status);
    }
}

async function sendRequest(path, options, isMutation) {
    const headers = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...options.headers,
    };
    const token = csrfCookie();

    if (token && isMutation) {
        headers['X-XSRF-TOKEN'] = token;
    }

    let body;

    if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(options.body);
    }

    return fetch(path, {
        ...options,
        body,
        credentials: 'same-origin',
        headers,
    });
}

export async function apiRequest(path, options = {}) {
    const method = options.method ?? 'GET';
    const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
    const { signal } = options;
    let response;

    try {
        response = await sendRequest(path, options, isMutation);
    } catch (error) {
        if (isAbortError(error)) {
            throw error;
        }

        throw new ApiError(NETWORK_ERROR_MESSAGE, 0, {}, {
            error_code: 'network_error',
            retryable: true,
        });
    }

    if (response.status === 419 && isMutation) {
        try {
            await refreshCsrfCookie(signal);
            response = await sendRequest(path, options, true);
        } catch (error) {
            if (isAbortError(error) || error instanceof ApiError) {
                throw error;
            }

            throw new ApiError(NETWORK_ERROR_MESSAGE, 0, {}, {
                error_code: 'network_error',
                retryable: true,
            });
        }
    }

    const payload = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
        if (response.status === 401 && typeof unauthorizedHandler === 'function') {
            unauthorizedHandler();
        }

        const sessionExpired = response.status === 419 && isMutation;

        throw new ApiError(
            sessionExpired
                ? SESSION_EXPIRED_MESSAGE
                : payload?.message ?? 'Something went wrong. Please try again.',
            response.status,
            payload?.errors ?? {},
            sessionExpired
                ? { ...(payload ?? {}), error_code: 'csrf_expired', retryable: false }
                : payload ?? {},
        );
    }

    return payload;
}
