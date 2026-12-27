import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
    const { updateUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ name: '', email: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;

        apiRequest('/api/profile')
            .then((data) => {
                if (active) {
                    setProfile(data);
                    setForm({ name: data.user.name, email: data.user.email });
                    setError('');
                }
            })
            .catch((requestError) => {
                if (active) {
                    setError(requestError.message);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [retry]);

    function updateField(field) {
        return (event) => {
            setForm((current) => ({ ...current, [field]: event.target.value }));
            setFieldErrors((current) => ({ ...current, [field]: undefined }));
        };
    }

    async function save(event) {
        event.preventDefault();
        setSaving(true); setError(''); setNotice(''); setFieldErrors({});
        try {
            const response = await apiRequest('/api/profile', { method: 'PATCH', body: form });
            updateUser(response.user);
            setProfile((current) => ({ ...current, user: response.user }));
            setNotice('Profile updated.');
        } catch (requestError) {
            const errors = requestError.errors ?? {};
            setFieldErrors(errors);
            setError(Object.keys(errors).length > 0 ? '' : requestError.message);
        }
        finally { setSaving(false); }
    }

    if (loading) return <main className="page-wrap"><div className="panel loading-state">Loading profile…</div></main>;
    if (!profile) {
        return (
            <main className="page-wrap">
                <div className="panel error-state">
                    <p>{error || 'Profile is unavailable.'}</p>
                    <button
                        className="button-secondary"
                        onClick={() => {
                            setLoading(true);
                            setError('');
                            setRetry((value) => value + 1);
                        }}
                        type="button"
                    >
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    return <main className="page-wrap">
        <span className="eyebrow"><span className="eyebrow-dot" /> Your account</span>
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Update your account details and review your learning milestones.</p>
        {error && <div className="inline-error" role="alert">{error}</div>}
        {notice && <div className="success-banner" role="status">{notice}</div>}
        <div className="profile-layout">
            <form className="panel detail-panel profile-form" onSubmit={save}>
                <h2 className="panel-heading">Account information</h2>
                <label className="profile-field">
                    Name
                    <input aria-invalid={Boolean(fieldErrors.name?.[0])} autoComplete="name" maxLength="100" onChange={updateField('name')} required value={form.name} />
                    {fieldErrors.name?.[0] && <small>{fieldErrors.name[0]}</small>}
                </label>
                <label className="profile-field">
                    Email
                    <input aria-invalid={Boolean(fieldErrors.email?.[0])} autoComplete="email" onChange={updateField('email')} required type="email" value={form.email} />
                    {fieldErrors.email?.[0] && <small>{fieldErrors.email[0]}</small>}
                </label>
                <button className="button-primary" disabled={saving} type="submit">{saving ? 'Saving…' : 'Save changes'}</button>
            </form>
            <section className="panel detail-panel">
                <h2 className="panel-heading">Learning record</h2>
                <p className="profile-level">Level {profile.level.level} · {profile.user.xp} XP</p>
                <div className="progress-track" role="progressbar" aria-label="Progress to next level" aria-valuenow={profile.level.level_progress_percentage} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${profile.level.level_progress_percentage}%` }} /></div>
                <div className="profile-stats">{[['Lessons', profile.stats.lessons_completed], ['Challenges', profile.stats.challenges_completed], ['Courses', profile.stats.courses_completed], ['Achievements', profile.stats.achievements_earned]].map(([label, value]) => <div className="profile-stat" key={label}><strong>{value}</strong><span>{label} completed/earned</span></div>)}</div>
            </section>
        </div>
    </main>;
}
