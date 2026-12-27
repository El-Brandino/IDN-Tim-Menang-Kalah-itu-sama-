import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LevelIndicator from '../components/ui/LevelIndicator.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import XPIndicator from '../components/ui/XPIndicator.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
    const { updateUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ name: '', email: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isActive = true;
        setError('');

        apiRequest('/api/profile')
            .then((data) => {
                if (isActive) {
                    setProfile(data);
                    setForm({ name: data.user.name, email: data.user.email });
                }
            })
            .catch((requestError) => {
                if (isActive) {
                    setError(requestError.message);
                }
            })
            .finally(() => {
                if (isActive) {
                    setIsLoading(false);
                }
            });

        return () => {
            isActive = false;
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
        setIsSaving(true);
        setError('');
        setNotice('');
        setFieldErrors({});

        try {
            const response = await apiRequest('/api/profile', { method: 'PATCH', body: form });
            updateUser(response.user);
            setProfile((current) => ({ ...current, user: response.user }));
            setNotice('Profile updated.');
        } catch (requestError) {
            const errors = requestError.errors ?? {};
            setFieldErrors(errors);
            setError(Object.keys(errors).length > 0 ? '' : requestError.message);
        } finally {
            setIsSaving(false);
        }
    }

    function retryLoad() {
        setIsLoading(true);
        setError('');
        setRetry((value) => value + 1);
    }

    if (isLoading) {
        return (
            <div className="page-container">
                <PageHeader eyebrow="Your account" title="Profile" />
                <LoadingState message="Loading profile…" />
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="page-container">
                <PageHeader eyebrow="Your account" title="Profile" />
                <ErrorState
                    message={error || 'Profile is unavailable.'}
                    onRetry={retryLoad}
                    title="Profile unavailable"
                />
            </div>
        );
    }

    const stats = [
        ['Lessons completed', profile.stats.lessons_completed],
        ['Challenges completed', profile.stats.challenges_completed],
        ['Courses completed', profile.stats.courses_completed],
        ['Achievements earned', profile.stats.achievements_earned],
    ];

    return (
        <div className="page-container">
            <PageHeader
                description="Update your account details and review your learning record."
                eyebrow="Your account"
                title="Profile"
            />

            {error && (
                <div aria-live="polite" className="inline-alert inline-alert-error" role="alert">
                    <Icon name="alert" />
                    <span>{error}</span>
                </div>
            )}
            {notice && (
                <div aria-live="polite" className="inline-alert inline-alert-success" role="status">
                    <Icon name="check" />
                    <span>{notice}</span>
                </div>
            )}

            <div className="profile-layout">
                <Card className="profile-form-card" padding="lg">
                    <div className="section-heading-row">
                        <div>
                            <p className="type-mono-label dashboard-card-label">Account details</p>
                            <h2 className="type-h2">Account information</h2>
                        </div>
                    </div>

                    <form className="profile-form" onSubmit={save}>
                        <label className="form-field" htmlFor="profile-name">
                            <span>Name</span>
                            <input
                                aria-describedby={fieldErrors.name?.[0] ? 'profile-name-error' : undefined}
                                aria-invalid={Boolean(fieldErrors.name?.[0]) || undefined}
                                autoComplete="name"
                                id="profile-name"
                                maxLength="100"
                                onChange={updateField('name')}
                                required
                                value={form.name}
                            />
                            {fieldErrors.name?.[0] && (
                                <small className="field-error" id="profile-name-error">
                                    {fieldErrors.name[0]}
                                </small>
                            )}
                        </label>

                        <label className="form-field" htmlFor="profile-email">
                            <span>Email</span>
                            <input
                                aria-describedby={fieldErrors.email?.[0] ? 'profile-email-error' : undefined}
                                aria-invalid={Boolean(fieldErrors.email?.[0]) || undefined}
                                autoComplete="email"
                                id="profile-email"
                                onChange={updateField('email')}
                                required
                                type="email"
                                value={form.email}
                            />
                            {fieldErrors.email?.[0] && (
                                <small className="field-error" id="profile-email-error">
                                    {fieldErrors.email[0]}
                                </small>
                            )}
                        </label>

                        <div className="profile-form-actions">
                            <Button isLoading={isSaving} loadingLabel="Saving changes…" type="submit">
                                Save changes
                            </Button>
                        </div>
                    </form>
                </Card>

                <Card className="profile-record-card" padding="lg">
                    <div className="profile-record-header">
                        <Avatar name={profile.user.name} size="lg" />
                        <div>
                            <p className="type-mono-label dashboard-card-label">Learning record</p>
                            <h2 className="type-h2">{profile.user.name}</h2>
                            <p className="profile-record-email">{profile.user.email}</p>
                        </div>
                    </div>

                    <div className="profile-level-row">
                        <LevelIndicator level={profile.level.level} />
                        <XPIndicator xp={profile.user.xp} />
                    </div>

                    <ProgressBar
                        label="Progress to next level"
                        showValue
                        value={profile.level.level_progress_percentage}
                        valueLabel={`${profile.level.xp_in_level}/100 XP`}
                    />
                    <p className="profile-level-note">
                        {profile.level.xp_to_next_level} XP to reach Level {profile.level.level + 1}.
                    </p>

                    <div className="profile-stats">
                        {stats.map(([label, value]) => (
                            <div className="profile-stat" key={label}>
                                <strong>{value}</strong>
                                <span>{label}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
}
