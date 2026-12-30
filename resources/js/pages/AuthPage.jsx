import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Icon from '../components/Icon.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const authBenefits = [
    { icon: 'route', text: 'Follow structured lessons in a clear order.' },
    { icon: 'code', text: 'Write real code and run it against tests.' },
    { icon: 'trophy', text: 'Save progress, XP, levels, and achievements.' },
];

function redirectTarget(from) {
    if (!from?.pathname) {
        return '/dashboard';
    }

    return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
}

export default function AuthPage({ mode }) {
    const isRegister = mode === 'register';
    const { user, login, register } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState(
        /** @type {Record<string, string[]>} */ ({}),
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const destination = redirectTarget(location.state?.from);

    useDocumentTitle(isRegister ? 'Create account' : 'Sign in');

    if (user) {
        return <Navigate replace to={destination} />;
    }

    function updateField(event) {
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
        setFieldErrors((current) => ({ ...current, [event.target.name]: undefined }));
    }

    async function submit(event) {
        event.preventDefault();
        setError('');
        setFieldErrors({});
        setIsSubmitting(true);

        try {
            if (isRegister) {
                await register(form);
            } else {
                await login({ email: form.email, password: form.password });
            }

            navigate(destination, { replace: true });
        } catch (requestError) {
            setError(requestError.message);
            setFieldErrors(requestError.errors ?? {});
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="auth-page" id="main-content">
            <section aria-label="About QuestLine" className="auth-aside">
                <Link aria-label="QuestLine home" className="auth-brand" to="/">
                    <Brand />
                </Link>
                <div className="auth-aside-copy">
                    <p className="eyebrow">
                        <span className="eyebrow-dot" />
                        Learn. Code. Progress.
                    </p>
                    <h2 className="type-h1">Learn a Concept. Write Real Code. Solve the Quest.</h2>
                    <p className="auth-aside-description">
                        A guided coding workspace that pairs focused lessons with real challenges and saved
                        progression.
                    </p>
                    <ul className="auth-benefit-list">
                        {authBenefits.map((benefit) => (
                            <li key={benefit.text}>
                                <span aria-hidden="true" className="auth-benefit-icon">
                                    <Icon name={benefit.icon} />
                                </span>
                                {benefit.text}
                            </li>
                        ))}
                    </ul>
                </div>
                <p className="auth-aside-footnote">
                    Your learning path, quest attempts, and achievements stay connected to your account.
                </p>
            </section>

            <section aria-labelledby="auth-title" className="auth-main">
                <div className="auth-mobile-brand">
                    <Link aria-label="QuestLine home" to="/">
                        <Brand />
                    </Link>
                </div>
                <div className="auth-card card">
                    <p className="eyebrow">
                        <span className="eyebrow-dot" />
                        Your learning space
                    </p>
                    <h1 className="auth-title" id="auth-title">
                        {isRegister ? 'Create your account.' : 'Welcome back.'}
                    </h1>
                    <p className="auth-subtitle">
                        {isRegister
                            ? 'Save your progress and start your first QuestLine path.'
                            : 'Sign in to pick up where your learning path left off.'}
                    </p>

                    {error && (
                        <div aria-live="polite" className="inline-alert inline-alert-error" role="alert">
                            <Icon name="alert" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form className="auth-form" onSubmit={submit}>
                        {isRegister && (
                            <label className="form-field" htmlFor="auth-name">
                                <span>Name</span>
                                <input
                                    aria-describedby={fieldErrors.name?.[0] ? 'auth-name-error' : undefined}
                                    aria-invalid={Boolean(fieldErrors.name?.[0]) || undefined}
                                    autoComplete="name"
                                    id="auth-name"
                                    maxLength={255}
                                    name="name"
                                    onChange={updateField}
                                    required
                                    value={form.name}
                                />
                                {fieldErrors.name?.[0] && (
                                    <small className="field-error" id="auth-name-error">
                                        {fieldErrors.name[0]}
                                    </small>
                                )}
                            </label>
                        )}
                        <label className="form-field" htmlFor="auth-email">
                            <span>Email</span>
                            <input
                                aria-describedby={fieldErrors.email?.[0] ? 'auth-email-error' : undefined}
                                aria-invalid={Boolean(fieldErrors.email?.[0]) || undefined}
                                autoComplete="email"
                                id="auth-email"
                                name="email"
                                onChange={updateField}
                                required
                                type="email"
                                value={form.email}
                            />
                            {fieldErrors.email?.[0] && (
                                <small className="field-error" id="auth-email-error">
                                    {fieldErrors.email[0]}
                                </small>
                            )}
                        </label>
                        <label className="form-field" htmlFor="auth-password">
                            <span>Password</span>
                            <input
                                aria-describedby={fieldErrors.password?.[0] ? 'auth-password-error' : undefined}
                                aria-invalid={Boolean(fieldErrors.password?.[0]) || undefined}
                                autoComplete={isRegister ? 'new-password' : 'current-password'}
                                id="auth-password"
                                minLength={isRegister ? 8 : undefined}
                                name="password"
                                onChange={updateField}
                                required
                                type="password"
                                value={form.password}
                            />
                            {fieldErrors.password?.[0] && (
                                <small className="field-error" id="auth-password-error">
                                    {fieldErrors.password[0]}
                                </small>
                            )}
                        </label>
                        {isRegister && (
                            <label className="form-field" htmlFor="auth-password-confirmation">
                                <span>Confirm password</span>
                                <input
                                    aria-describedby={
                                        fieldErrors.password_confirmation?.[0]
                                            ? 'auth-password-confirmation-error'
                                            : undefined
                                    }
                                    aria-invalid={Boolean(fieldErrors.password_confirmation?.[0]) || undefined}
                                    autoComplete="new-password"
                                    id="auth-password-confirmation"
                                    minLength={8}
                                    name="password_confirmation"
                                    onChange={updateField}
                                    required
                                    type="password"
                                    value={form.password_confirmation}
                                />
                                {fieldErrors.password_confirmation?.[0] && (
                                    <small className="field-error" id="auth-password-confirmation-error">
                                        {fieldErrors.password_confirmation[0]}
                                    </small>
                                )}
                            </label>
                        )}
                        <Button
                            className="auth-submit"
                            isLoading={isSubmitting}
                            loadingLabel={isRegister ? 'Creating account…' : 'Signing in…'}
                            size="lg"
                            type="submit"
                        >
                            {isRegister ? 'Create account' : 'Sign in'}
                        </Button>
                    </form>

                    <p className="auth-switch">
                        {isRegister ? 'Already have an account?' : 'New to QuestLine?'}{' '}
                        <Link to={isRegister ? '/login' : '/register'}>
                            {isRegister ? 'Sign in' : 'Create an account'}
                        </Link>
                    </p>
                </div>

                <Link className="auth-back-link" to="/">
                    <Icon name="back" /> Back to home
                </Link>
            </section>
        </main>
    );
}
