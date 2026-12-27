import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, setUnauthorizedHandler } from '../api.js';

const AuthContext = createContext(null);
const STORAGE_KEY = 'questline.user';

function readCachedUser() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);

        return raw ? JSON.parse(raw) : null;
    } catch {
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
        // Storage unavailable (private mode etc.) — auth still works, just without cache.
    }
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(readCachedUser);
    const [isLoading, setIsLoading] = useState(() => readCachedUser() === null);

    const updateUser = useCallback((nextUser) => {
        setUser(nextUser);
        writeCachedUser(nextUser);
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            writeCachedUser(null);
            setUser(null);
        });

        return () => {
            setUnauthorizedHandler(null);
        };
    }, []);

    useEffect(() => {
        let isMounted = true;

        apiRequest('/api/user')
            .then((response) => {
                if (isMounted && response?.user) {
                    setUser(response.user);
                    writeCachedUser(response.user);
                }
            })
            .catch((requestError) => {
                // Only drop the cached user when the session is actually rejected;
                // network/server hiccups keep the last known user on screen.
                if (isMounted && requestError?.status === 401) {
                    setUser(null);
                    writeCachedUser(null);
                }
            })
            .finally(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    async function login(credentials) {
        const response = await apiRequest('/api/login', { method: 'POST', body: credentials });
        updateUser(response.user);

        return response.user;
    }

    async function register(details) {
        const response = await apiRequest('/api/register', { method: 'POST', body: details });
        updateUser(response.user);

        return response.user;
    }

    async function logout() {
        await apiRequest('/api/logout', { method: 'POST' });
        updateUser(null);
    }

    const value = useMemo(
        () => ({ user, isLoading, login, register, logout, updateUser }),
        [user, isLoading, updateUser],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider.');
    }

    return context;
}
