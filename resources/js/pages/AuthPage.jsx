import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
    const isRegister = mode === 'register';
    const { user, isLoading, login, register } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (isLoading) {
        return <main className="page-wrap"><div className="loading-state">Checking your session…</div></main>;
    }

    if (user) {
        return <Navigate replace to="/dashboard" />;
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

            navigate(location.state?.from?.pathname ?? '/dashboard', { replace: true });
        } catch (requestError) {
            setError(requestError.message);
            setFieldErrors(requestError.errors ?? {});
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="auth-wrap">
            <Link aria-label="QuestLine home" className="auth-brand" to="/"><Brand /></Link>
            <section aria-labelledby="auth-title" className="panel auth-panel">
                <span className="eyebrow"><span className="eyebrow-dot" /> Your learning space</span>
                <h1 className="auth-title" id="auth-title">{isRegister ? 'Create your account.' : 'Welcome back.'}</h1>
                <p className="auth-subtitle">{isRegister ? 'Save your progress and keep moving through the learning path.' : 'Sign in to pick up where your learning path left off.'}</p>

                {error && <div aria-live="polite" className="form-error">{error}</div>}

                <form className="auth-form" onSubmit={submit}>
                    {isRegister && (
                        <label className="form-field">
                            <span>Name</span>
                            <input autoComplete="name" maxLength="255" name="name" onChange={updateField} required value={form.name} />
                            {fieldErrors.name?.[0] && <small>{fieldErrors.name[0]}</small>}
                        </label>
                    )}
                    <label className="form-field">
                        <span>Email</span>
                        <input autoComplete="email" name="email" onChange={updateField} required type="email" value={form.email} />
                        {fieldErrors.email?.[0] && <small>{fieldErrors.email[0]}</small>}
                    </label>
                    <label className="form-field">
                        <span>Password</span>
                        <input autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 8 : undefined} name="password" onChange={updateField} required type="password" value={form.password} />
                        {fieldErrors.password?.[0] && <small>{fieldErrors.password[0]}</small>}
                    </label>
                    {isRegister && (
                        <label className="form-field">
                            <span>Confirm password</span>
                            <input autoComplete="new-password" minLength="8" name="password_confirmation" onChange={updateField} required type="password" value={form.password_confirmation} />
                        </label>
                    )}
                    <button className="button-primary auth-submit" disabled={isSubmitting} type="submit">
                        {isSubmitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
                    </button>
                </form>

                <p className="auth-switch">
                    {isRegister ? 'Already have an account?' : 'New to QuestLine?'}{' '}
                    <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
                </p>
            </section>
        </main>
    );
}
