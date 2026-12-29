import React from 'react';
import { useLocation } from 'react-router-dom';
import ErrorBoundary from './ErrorBoundary.jsx';
import { ButtonLink } from './ui/Button.jsx';
import ErrorState from './ui/ErrorState.jsx';

function RouteErrorFallback({ reset }) {
    return (
        <div className="page-container">
            <ErrorState
                action={
                    <ButtonLink to="/" variant="secondary">
                        Back to home
                    </ButtonLink>
                }
                message="Something went wrong while showing this page. Your saved progress is safe."
                onRetry={reset}
                retryLabel="Try again"
                title="This page hit a snag"
            />
        </div>
    );
}

export default function RouteErrorBoundary({ children }) {
    const location = useLocation();

    return (
        <ErrorBoundary fallback={RouteErrorFallback} resetKey={location.pathname}>
            {children}
        </ErrorBoundary>
    );
}
