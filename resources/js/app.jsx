import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './components/App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Icon from './components/Icon.jsx';
import Button from './components/ui/Button.jsx';
import ErrorState from './components/ui/ErrorState.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

const rootElement = document.getElementById('app');

function RootErrorFallback() {
    return (
        <main className="route-state" id="main-content">
            <ErrorState
                action={
                    <Button onClick={() => window.location.reload()}>
                        <Icon name="refresh" /> Reload page
                    </Button>
                }
                className="route-state-panel"
                message="An unexpected error interrupted QuestLine. Reload the page to continue."
                title="Something went wrong"
            />
        </main>
    );
}

if (rootElement) {
    createRoot(rootElement).render(
        <React.StrictMode>
            <ErrorBoundary fallback={RootErrorFallback}>
                <AuthProvider>
                    <BrowserRouter>
                        <App />
                    </BrowserRouter>
                </AuthProvider>
            </ErrorBoundary>
        </React.StrictMode>,
    );
}
