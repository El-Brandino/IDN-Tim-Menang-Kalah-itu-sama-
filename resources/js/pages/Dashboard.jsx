import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../api.js';

export default function Dashboard() {
    const { user } = useAuth();
    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isMounted = true;

        apiRequest('/api/dashboard')
            .then((response) => {
                if (isMounted) {
                    setDashboard(response);
                }
            })
            .catch((requestError) => {
                if (isMounted) {
                    setError(requestError.message);
                }
            })
            .finally(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const progress = dashboard?.courses ?? [];
    const current = dashboard?.continue_learning;
    const level = dashboard?.level;

    return (
        <main className="page-wrap">
            <div className="welcome-row">
                <div>
                    <span className="eyebrow"><span className="eyebrow-dot" /> Your learning space</span>
                    <h1 className="page-title">Welcome back, {user.name.split(' ')[0]}.</h1>
                    <p className="page-subtitle">Pick up a new concept, try it in code, and see what you can make happen.</p>
                </div>
                <Link className="button-primary" to="/courses">Explore courses <Icon name="arrow" /></Link>
            </div>

            <div className="dashboard-grid">
                <section aria-labelledby="learning-heading" className="panel learning-panel">
                    <div className="panel-heading-row">
                        <h2 className="panel-heading" id="learning-heading">Your learning path</h2>
                        <span className="panel-kicker">Saved to your account</span>
                    </div>
                    {isLoading ? (
                        <div aria-live="polite" className="loading-state compact-loading">Loading your progress…</div>
                    ) : error ? (
                        <div aria-live="polite" className="inline-error">{error}</div>
                    ) : current ? (
                        <div className="progress-course">
                            <div className="progress-course-copy">
                                <span aria-hidden="true" className="language-mark">→</span>
                                <div>
                                    <h3>{current.challenge_id ? current.challenge_title : current.lesson_title}</h3>
                                    <p>{current.challenge_id ? `${current.lesson_title} · ` : ''}{current.course_title} · {current.progress_percentage}% complete</p>
                                </div>
                            </div>
                            <div aria-label={`${current.progress_percentage}% complete`} className="progress-track" role="progressbar" aria-valuenow={current.progress_percentage} aria-valuemin="0" aria-valuemax="100">
                                <span style={{ width: `${current.progress_percentage}%` }} />
                            </div>
                            {current.challenge_id ? (
                                <Link className="button-secondary" to={`/challenges/${current.challenge_id}`}>Continue quest <Icon name="arrow" /></Link>
                            ) : (
                                <Link className="button-secondary" to={`/lessons/${current.lesson_id}`}>Continue learning <Icon name="arrow" /></Link>
                            )}
                        </div>
                    ) : progress.length ? (
                        <div className="empty-learning completed-learning">
                            <div className="empty-copy">
                                <h3>Your current learning paths are complete.</h3>
                                <p>Your progress is saved. Choose another course whenever you’re ready for a new concept.</p>
                                <Link className="button-secondary" style={{ marginTop: 16 }} to="/courses">Explore another course <Icon name="arrow" /></Link>
                            </div>
                            <span aria-hidden="true" className="journey-mark completed-mark"><Icon name="check" /></span>
                        </div>
                    ) : (
                        <div className="empty-learning">
                            <div className="empty-copy">
                                <h3>Your first course starts here.</h3>
                                <p>Choose a course to see its learning path. Your lessons and progress will show up here as you go.</p>
                                <Link className="button-secondary" style={{ marginTop: 16 }} to="/courses">Browse courses <Icon name="arrow" /></Link>
                            </div>
                            <span aria-hidden="true" className="journey-mark"><Icon name="book" /></span>
                        </div>
                    )}
                </section>

                <section aria-labelledby="progress-heading" className="panel side-panel">
                    <div className="panel-heading-row">
                        <h2 className="panel-heading" id="progress-heading">Your progress</h2>
                        <span className="panel-kicker">Learner level</span>
                    </div>
                    <div className="xp-display">
                        <span aria-hidden="true" className="xp-icon"><Icon name="bolt" /></span>
                        <div>
                            <div className="xp-number">{dashboard?.user?.xp ?? user.xp} XP</div>
                            <div className="xp-label">{level?.xp_to_next_level ?? 100} XP to next level</div>
                        </div>
                    </div>
                    <div className="progress-track" role="progressbar" aria-label="Progress to next level" aria-valuenow={level?.level_progress_percentage ?? 0} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${level?.level_progress_percentage ?? 0}%` }} /></div>
                    <div className="level-row"><span>Level {level?.level ?? user.level}</span><span>{dashboard?.courses_started ?? 0} courses started</span></div>
                    <p className="progress-note">{dashboard?.overall_progress_percentage ?? 0}% average course progress · {dashboard?.completed_challenges ?? 0} challenges completed.</p>
                </section>
            </div>

            <section aria-labelledby="activity-heading" className="panel activity-panel">
                <div className="panel-heading-row">
                    <h2 className="panel-heading" id="activity-heading">Recent activity</h2>
                    <span className="panel-kicker">Learning history</span>
                </div>
                {isLoading ? (
                    <div aria-live="polite" className="activity-empty">Loading recent progress…</div>
                ) : error ? (
                    <div className="activity-empty">Your activity is temporarily unavailable.</div>
                ) : dashboard?.recent_activity?.length ? (
                    <div className="activity-list">{dashboard.recent_activity.map((item, index) => <div className="activity-empty" key={`${item.type}-${index}`}><Icon name={item.type === 'challenge' ? 'bolt' : 'check'} /> {item.type === 'challenge' ? 'Completed challenge' : 'Completed lesson'}: {item.title} · {item.course}</div>)}</div>
                ) : (
                    <div className="activity-empty"><Icon name="clock" /> No activity yet. Your first completed lesson will start your learning history.</div>
                )}
            </section>
            <section aria-labelledby="achievement-heading" className="panel activity-panel">
                <div className="panel-heading-row"><h2 className="panel-heading" id="achievement-heading">Achievements</h2><Link className="panel-kicker" to="/achievements">View all</Link></div>
                {isLoading ? (
                    <div aria-live="polite" className="activity-empty">Loading achievements…</div>
                ) : error ? (
                    <div className="activity-empty">Achievements are temporarily unavailable.</div>
                ) : dashboard?.achievements?.length ? (
                    <div className="achievement-list">{dashboard.achievements.map((achievement) => <div className="achievement-item" key={achievement.id}><strong>{achievement.name}</strong><span>{achievement.description}</span></div>)}</div>
                ) : (
                    <div className="activity-empty">Complete lessons and coding challenges to earn achievements.</div>
                )}
            </section>
        </main>
    );
}
