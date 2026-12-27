export class ApiError extends Error {
    constructor(message, status, errors = {}, payload = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
        this.code = payload.error_code ?? null;
        this.retryable = payload.retryable === true;
        this.payload = payload;
    }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

function csrfCookie() {
    const cookie = document.cookie.split('; ').find((value) => value.startsWith('XSRF-TOKEN='));

    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : null;
}

async function refreshCsrfCookie() {
    const response = await fetch('/sanctum/csrf-cookie', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
    });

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

    if (isMutation) {
        await refreshCsrfCookie();
    }

    let response = await sendRequest(path, options, isMutation);

    if (response.status === 419 && isMutation) {
        await refreshCsrfCookie();
        response = await sendRequest(path, options, true);
    }

    const payload = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
        if (response.status === 401 && typeof unauthorizedHandler === 'function') {
            unauthorizedHandler();
        }

        throw new ApiError(
            payload?.message ?? 'Something went wrong. Please try again.',
            response.status,
            payload?.errors ?? {},
            payload ?? {},
        );
    }

    return payload;
}
