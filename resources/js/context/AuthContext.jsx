import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, setUnauthorizedHandler } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        setUnauthorizedHandler(() => setUser(null));

        return () => {
            setUnauthorizedHandler(null);
        };
    }, []);

    useEffect(() => {
        let isMounted = true;

        apiRequest('/api/user')
            .then((response) => {
                if (isMounted) {
                    setUser(response.user);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setUser(null);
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
        setUser(response.user);

        return response.user;
    }

    async function register(details) {
        const response = await apiRequest('/api/register', { method: 'POST', body: details });
        setUser(response.user);

        return response.user;
    }

    async function logout() {
        await apiRequest('/api/logout', { method: 'POST' });
        setUser(null);
    }

    const value = useMemo(() => ({ user, isLoading, login, register, logout, updateUser: setUser }), [user, isLoading]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider.');
    }

    return context;
}
