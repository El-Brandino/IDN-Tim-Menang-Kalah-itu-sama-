import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <main aria-live="polite" className="page-wrap"><div className="loading-state">Checking your session…</div></main>;
    }

    if (!user) {
        return <Navigate replace state={{ from: location }} to="/login" />;
    }

    return children;
}
