import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import ErrorBoundary from './ErrorBoundary.jsx';
import RouteErrorBoundary from './RouteErrorBoundary.jsx';

/** @returns {never} */
function Bomb() {
    throw new Error('Boom');
}

function Safe() {
    return <p>Safe content</p>;
}

function NavButton() {
    const navigate = useNavigate();

    return (
        <button onClick={() => navigate('/safe')} type="button">
            Go safe
        </button>
    );
}

describe('ErrorBoundary', () => {
    it('renders its children when nothing throws', () => {
        render(
            <ErrorBoundary>
                <Safe />
            </ErrorBoundary>,
        );

        expect(screen.getByText('Safe content')).toBeInTheDocument();
    });

    it('renders the default recovery UI when a child throws', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});

        render(
            <ErrorBoundary>
                <Bomb />
            </ErrorBoundary>,
        );

        const alert = screen.getByRole('alert');

        expect(within(alert).getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
        expect(
            within(alert).getByText(
                'An unexpected error interrupted this page. Try again, or reload if the problem continues.',
            ),
        ).toBeInTheDocument();
        expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });

    it('passes the error and a working reset handler to a custom fallback', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const onError = vi.fn();
        let shouldThrow = true;

        function MaybeBomb() {
            if (shouldThrow) {
                throw new Error('Boom');
            }

            return <p>Recovered content</p>;
        }

        render(
            <ErrorBoundary
                fallback={({ error, reset }) => (
                    <div>
                        <p>{error.message}</p>
                        <button
                            onClick={() => {
                                shouldThrow = false;
                                reset();
                            }}
                            type="button"
                        >
                            Recover
                        </button>
                    </div>
                )}
                onError={onError}
            >
                <MaybeBomb />
            </ErrorBoundary>,
        );

        expect(screen.getByText('Boom')).toBeInTheDocument();
        expect(onError).toHaveBeenCalled();
        expect(onError.mock.calls[0][0]).toMatchObject({ message: 'Boom' });

        await userEvent.click(screen.getByRole('button', { name: 'Recover' }));

        expect(screen.getByText('Recovered content')).toBeInTheDocument();
    });

    it('clears its error state when resetKey changes', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});

        const { rerender } = render(
            <ErrorBoundary resetKey="/a">
                <Bomb />
            </ErrorBoundary>,
        );

        expect(screen.getByRole('alert')).toBeInTheDocument();

        rerender(
            <ErrorBoundary resetKey="/b">
                <Safe />
            </ErrorBoundary>,
        );

        expect(screen.getByText('Safe content')).toBeInTheDocument();
    });
});

describe('RouteErrorBoundary', () => {
    it('renders child routes when nothing throws', () => {
        render(
            <MemoryRouter>
                <RouteErrorBoundary>
                    <p>Route content</p>
                </RouteErrorBoundary>
            </MemoryRouter>,
        );

        expect(screen.getByText('Route content')).toBeInTheDocument();
    });

    it('shows the route fallback with retry and home actions, and resets on navigation', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});

        render(
            <MemoryRouter initialEntries={['/']}>
                <NavButton />
                <RouteErrorBoundary>
                    <Routes>
                        <Route element={<Bomb />} path="/" />
                        <Route element={<p>Safe route</p>} path="/safe" />
                    </Routes>
                </RouteErrorBoundary>
            </MemoryRouter>,
        );

        const alert = screen.getByRole('alert');

        expect(within(alert).getByRole('heading', { name: 'This page hit a snag' })).toBeInTheDocument();
        expect(
            within(alert).getByText(
                'Something went wrong while showing this page. Your saved progress is safe.',
            ),
        ).toBeInTheDocument();
        expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
        expect(within(alert).getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');

        await userEvent.click(screen.getByRole('button', { name: 'Go safe' }));

        expect(screen.getByText('Safe route')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
