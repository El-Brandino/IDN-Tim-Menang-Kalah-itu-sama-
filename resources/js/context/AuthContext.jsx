import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setUnauthorizedHandler } from '../api.js';

const AuthContext = createContext(null);
const STORAGE_KEY = 'questline.user';

/**
 * Cached users must look like the backend UserResource payload.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isCachedUser(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return false;
    }

    const candidate = /** @type {Record<string, unknown>} */ (value);

    return (
        (typeof candidate.id === 'number' || typeof candidate.id === 'string') &&
        typeof candidate.name === 'string' &&
        typeof candidate.email === 'string'
    );
}

function readCachedUser() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return null;
        }

        const parsed = JSON.parse(raw);

        if (!isCachedUser(parsed)) {
            window.localStorage.removeItem(STORAGE_KEY);

            return null;
        }

        return parsed;
    } catch {
        try {
            window.localStorage.removeItem(STORAGE_KEY);
        } catch {
            // Storage unavailable (private mode etc), nothing to clear.
        }

        return null;
    }
}

function writeCachedUser(user) {
    try {
        if (user) {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
        } else {
            window.localStorage.removeItem(STORAGE_KEY);
        }
    } catch {
        // Storage unavailable (private mode etc), auth still works, just without cache.
    }
}

function requireResponseUser(response) {
    if (!isCachedUser(response?.user)) {
        throw new Error('The server returned an incomplete account response. Please try again.');
    }

    return response.user;
}

export function AuthProvider({ children }) {
    const [{ user, isLoading }, setAuthState] = useState(() => {
        const cachedUser = readCachedUser();

        return { user: cachedUser, isLoading: cachedUser === null };
    });

    const updateUser = useCallback((nextUser) => {
        setAuthState((previous) => ({ ...previous, user: nextUser }));
        writeCachedUser(nextUser);
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            writeCachedUser(null);
            setAuthState((previous) => ({ ...previous, user: null, isLoading: false }));
        });

        return () => {
            setUnauthorizedHandler(null);
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        let isMounted = true;

        apiRequest('/api/user', { signal: controller.signal })
            .then((response) => {
                if (isMounted && isCachedUser(response?.user)) {
                    setAuthState((previous) => ({ ...previous, user: response.user }));
                    writeCachedUser(response.user);
                }
            })
            .catch((requestError) => {
                // Only drop the cached user when the session is actually rejected;
                // network/server hiccups keep the last known user on screen.
                if (isMounted && requestError?.status === 401) {
                    writeCachedUser(null);
                    setAuthState((previous) => ({ ...previous, user: null }));
                }
            })
            .finally(() => {
                if (isMounted) {
                    setAuthState((previous) => ({ ...previous, isLoading: false }));
                }
            });

        return () => {
            isMounted = false;
            controller.abort();
        };
    }, []);

    async function login(credentials) {
        const response = await apiRequest('/api/login', { method: 'POST', body: credentials });
        const nextUser = requireResponseUser(response);
        updateUser(nextUser);

        return nextUser;
    }

    async function register(details) {
        const response = await apiRequest('/api/register', { method: 'POST', body: details });
        const nextUser = requireResponseUser(response);
        updateUser(nextUser);

        return nextUser;
    }

    async function logout() {
        try {
            await apiRequest('/api/logout', { method: 'POST' });
        } catch (requestError) {
            // A rejected session is already logged out; anything else keeps the
            // user signed in so the UI can report the failure honestly.
            if (requestError?.status !== 401) {
                throw requestError;
            }
        }

        updateUser(null);
    }

    const value = { user, isLoading, login, register, logout, updateUser };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider.');
    }

    return context;
}
