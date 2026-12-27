import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import LoadingState from './ui/LoadingState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return (
            <main className="route-state" id="main-content">
                <LoadingState className="route-state-panel" message="Checking your session…" />
            </main>
        );
    }

    if (!user) {
        return <Navigate replace state={{ from: location }} to="/login" />;
    }

    return children;
}
