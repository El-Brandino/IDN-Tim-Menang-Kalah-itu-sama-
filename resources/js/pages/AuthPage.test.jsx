import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

vi.mock('../context/AuthContext.jsx', () => ({
    useAuth: vi.fn(),
}));

import { useAuth } from '../context/AuthContext.jsx';
import AuthPage from './AuthPage.jsx';

const mockedUseAuth = vi.mocked(useAuth);
const destination = { pathname: '/lessons/7', search: '?tab=console', hash: '#output' };
const signedInUser = { id: 1, name: 'Ada', email: 'ada@example.com', xp: 0, level: 1 };

function Target() {
    const location = useLocation();

    return <div data-testid="target">{`${location.pathname}${location.search}${location.hash}`}</div>;
}

/**
 * @param {{ initialEntry?: string | { pathname: string, state?: unknown }, mode?: 'login' | 'register' }} [options]
 */
function renderAuth({ initialEntry = '/login', mode = 'login' } = {}) {
    const path = mode === 'register' ? '/register' : '/login';

    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
                <Route element={<AuthPage mode={mode} />} path={path} />
                <Route element={<Target />} path="/lessons/:lessonId" />
                <Route element={<Target />} path="/dashboard" />
            </Routes>
        </MemoryRouter>,
    );
}

function authValue(overrides = {}) {
    return {
        user: null,
        login: vi.fn(),
        register: vi.fn(),
        ...overrides,
    };
}

async function fillLogin() {
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
}

describe('AuthPage', () => {
    beforeEach(() => {
        mockedUseAuth.mockReturnValue(authValue());
    });

    it('redirects a signed-in user to the saved destination including query and hash', async () => {
        mockedUseAuth.mockReturnValue(authValue({ user: signedInUser }));

        renderAuth({ initialEntry: { pathname: '/login', state: { from: destination } } });

        expect(await screen.findByTestId('target')).toHaveTextContent('/lessons/7?tab=console#output');
        expect(document.title).toBe('Sign in | QuestLine');
    });

    it('redirects a signed-in user to the dashboard when no destination was saved', async () => {
        mockedUseAuth.mockReturnValue(authValue({ user: signedInUser }));

        renderAuth();

        expect(await screen.findByTestId('target')).toHaveTextContent('/dashboard');
    });

    it('navigates to the saved destination after a successful login', async () => {
        const login = vi.fn().mockResolvedValue(signedInUser);

        mockedUseAuth.mockReturnValue(authValue({ login }));

        renderAuth({ initialEntry: { pathname: '/login', state: { from: destination } } });

        await fillLogin();
        await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(login).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'secret123' });
        expect(await screen.findByTestId('target')).toHaveTextContent('/lessons/7?tab=console#output');
    });

    it('shows validation errors returned by the server in register mode', async () => {
        const register = vi.fn().mockRejectedValue(
            Object.assign(new Error('The email has already been taken.'), {
                errors: { email: ['The email has already been taken.'] },
            }),
        );

        mockedUseAuth.mockReturnValue(authValue({ register }));

        renderAuth({ initialEntry: '/register', mode: 'register' });

        const emailInput = screen.getByLabelText('Email');

        await userEvent.type(screen.getByLabelText('Name'), 'Ada');
        await userEvent.type(emailInput, 'ada@example.com');
        await userEvent.type(screen.getByLabelText('Password'), 'secret123');
        await userEvent.type(screen.getByLabelText('Confirm password'), 'secret123');
        await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

        await waitFor(() => expect(emailInput).toHaveAttribute('aria-invalid', 'true'));

        expect(register).toHaveBeenCalledWith({
            name: 'Ada',
            email: 'ada@example.com',
            password: 'secret123',
            password_confirmation: 'secret123',
        });
        expect(emailInput).toHaveAttribute('aria-describedby', 'auth-email-error');
        expect(
            screen.getByText('The email has already been taken.', { selector: '.field-error' }),
        ).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('The email has already been taken.');
    });

    it('stays on the page and shows the error when login fails', async () => {
        const login = vi
            .fn()
            .mockRejectedValue(
                Object.assign(
                    new Error('We could not reach the server. Check your connection and try again.'),
                    { code: 'network_error' },
                ),
            );

        mockedUseAuth.mockReturnValue(authValue({ login }));

        renderAuth();

        await fillLogin();
        await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent(
                'We could not reach the server. Check your connection and try again.',
            ),
        );
        expect(screen.queryByTestId('target')).not.toBeInTheDocument();
    });
});
