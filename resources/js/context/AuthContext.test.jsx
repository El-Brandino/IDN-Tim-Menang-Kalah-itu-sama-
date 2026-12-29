import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext.jsx';

const STORAGE_KEY = 'questline.user';
const cachedAda = { id: 1, name: 'Ada', email: 'ada@example.com', xp: 10, level: 1 };
const invalidAccountError = 'The server returned an incomplete account response. Please try again.';

function jsonResponse(status, body = null) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: vi.fn().mockResolvedValue(body),
    };
}

function mockFetch(handler) {
    const fetchMock = vi.fn(async (path, options = {}) => handler(path, options));

    vi.stubGlobal('fetch', fetchMock);

    return fetchMock;
}

function Consumer() {
    const { user, isLoading, login, logout, register } = useAuth();
    const [error, setError] = React.useState('');

    function run(action) {
        action().catch((requestError) => setError(requestError.message));
    }

    return (
        <div>
            <span data-testid="loading">{isLoading ? 'yes' : 'no'}</span>
            <span data-testid="user">{user ? `${user.name} (${user.email})` : 'guest'}</span>
            <span data-testid="error">{error}</span>
            <button onClick={() => run(logout)} type="button">
                Logout
            </button>
            <button
                onClick={() => run(() => login({ email: 'ada@example.com', password: 'secret' }))}
                type="button"
            >
                Login
            </button>
            <button
                onClick={() =>
                    run(() =>
                        register({
                            name: 'New Learner',
                            email: 'new@example.com',
                            password: 'secret123',
                            password_confirmation: 'secret123',
                        }),
                    )
                }
                type="button"
            >
                Register
            </button>
        </div>
    );
}

function renderAuth() {
    return render(
        <AuthProvider>
            <Consumer />
        </AuthProvider>,
    );
}

describe('AuthProvider', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('clears a malformed cached user and falls back to guest state', async () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ name: 42 }));
        mockFetch(() => jsonResponse(401, { message: 'Unauthenticated.' }));

        renderAuth();

        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

        await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('no'));
        expect(screen.getByTestId('user')).toHaveTextContent('guest');
    });

    it('clears a non-JSON cached user on boot', async () => {
        window.localStorage.setItem(STORAGE_KEY, '{not valid json');
        mockFetch(() => jsonResponse(401, { message: 'Unauthenticated.' }));

        renderAuth();

        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

        await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('no'));
        expect(screen.getByTestId('user')).toHaveTextContent('guest');
    });

    it('renders a cached user immediately and refreshes it from the server', async () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedAda));
        let resolveUser = null;
        const fetchMock = mockFetch((path) => {
            if (path === '/api/user') {
                return new Promise((resolve) => {
                    resolveUser = resolve;
                });
            }

            return Promise.resolve(jsonResponse(404, { message: 'Not found.' }));
        });

        renderAuth();

        expect(screen.getByTestId('user')).toHaveTextContent('Ada (ada@example.com)');
        expect(screen.getByTestId('loading')).toHaveTextContent('no');
        expect(fetchMock).toHaveBeenCalledWith('/api/user', expect.objectContaining({ signal: expect.anything() }));

        await act(async () => {
            resolveUser(
                jsonResponse(200, {
                    user: { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', xp: 90, level: 2 },
                }),
            );
        });

        await waitFor(() =>
            expect(screen.getByTestId('user')).toHaveTextContent('Ada Lovelace (ada@example.com)'),
        );
        expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY))).toMatchObject({
            name: 'Ada Lovelace',
            xp: 90,
            level: 2,
        });
    });

    it('signs the cached user out when background revalidation returns 401', async () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedAda));
        mockFetch(() => jsonResponse(401, { message: 'Unauthenticated.' }));

        renderAuth();

        expect(screen.getByTestId('user')).toHaveTextContent('Ada (ada@example.com)');

        await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('guest'));
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('keeps the cached user when background revalidation fails with a network error', async () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedAda));
        const fetchMock = mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));

        renderAuth();

        await waitFor(() => expect(fetchMock).toHaveBeenCalled());

        await act(async () => {
            await new Promise((resolve) => {
                setTimeout(resolve, 0);
            });
        });

        expect(screen.getByTestId('user')).toHaveTextContent('Ada (ada@example.com)');
        expect(screen.getByTestId('loading')).toHaveTextContent('no');
        expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    });

    it('clears the user and cached entry on logout', async () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedAda));
        const fetchMock = mockFetch((path) => {
            if (path === '/api/logout') {
                return jsonResponse(204);
            }

            return jsonResponse(200, { user: cachedAda });
        });

        renderAuth();

        await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/user', expect.anything()));

        await userEvent.click(screen.getByRole('button', { name: 'Logout' }));

        await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('guest'));
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

        const logoutCall = fetchMock.mock.calls.find(([path]) => path === '/api/logout');

        expect(logoutCall[1].method).toBe('POST');
    });

    it('treats a 401 on logout as already logged out', async () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedAda));
        mockFetch((path) => {
            if (path === '/api/logout') {
                return jsonResponse(401, { message: 'Unauthenticated.' });
            }

            return jsonResponse(200, { user: cachedAda });
        });

        renderAuth();

        await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('Ada (ada@example.com)'));

        await userEvent.click(screen.getByRole('button', { name: 'Logout' }));

        await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('guest'));
        expect(screen.getByTestId('error')).toHaveTextContent('');
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('keeps the user signed in when logout fails on the server', async () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedAda));
        mockFetch((path) => {
            if (path === '/api/logout') {
                return jsonResponse(500, { message: 'Server unavailable.' });
            }

            return jsonResponse(200, { user: cachedAda });
        });

        renderAuth();

        await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('Ada (ada@example.com)'));

        await userEvent.click(screen.getByRole('button', { name: 'Logout' }));

        await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('Server unavailable.'));
        expect(screen.getByTestId('user')).toHaveTextContent('Ada (ada@example.com)');
        expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    });

    it('stores the returned user after a successful login', async () => {
        const grace = { id: 2, name: 'Grace', email: 'grace@example.com', xp: 0, level: 1 };
        const fetchMock = mockFetch((path) => {
            if (path === '/api/login') {
                return jsonResponse(200, { user: grace });
            }

            return jsonResponse(401, { message: 'Unauthenticated.' });
        });

        renderAuth();

        await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('no'));

        await userEvent.click(screen.getByRole('button', { name: 'Login' }));

        await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('Grace (grace@example.com)'));
        expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY))).toMatchObject({ name: 'Grace' });

        const loginCall = fetchMock.mock.calls.find(([path]) => path === '/api/login');

        expect(loginCall[1].method).toBe('POST');
        expect(JSON.parse(loginCall[1].body)).toEqual({
            email: 'ada@example.com',
            password: 'secret',
        });
    });

    it('rejects an incomplete account response on register without signing the user in', async () => {
        mockFetch((path) => {
            if (path === '/api/register') {
                return jsonResponse(201, { user: { id: 9 } });
            }

            return jsonResponse(401, { message: 'Unauthenticated.' });
        });

        renderAuth();

        await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('no'));

        await userEvent.click(screen.getByRole('button', { name: 'Register' }));

        await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent(invalidAccountError));
        expect(screen.getByTestId('user')).toHaveTextContent('guest');
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    });
});
