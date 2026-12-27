import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AchievementCard from '../components/AchievementCard.jsx';
import CourseProgressCard from '../components/CourseProgressCard.jsx';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import { ButtonLink } from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import ProgressRing from '../components/ui/ProgressRing.jsx';
import { apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
    const { user, updateUser } = useAuth();
    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isMounted = true;
        setError('');

        apiRequest('/api/dashboard')
            .then((response) => {
                if (isMounted) {
                    setDashboard(response);
                    if (response.user) {
                        updateUser(response.user);
                    }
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
    }, [retry, updateUser]);

    const displayUser = dashboard?.user ?? user;
    const firstName = (displayUser?.name ?? 'Learner').trim().split(/\s+/)[0];
    const progress = dashboard?.courses ?? [];
    const current = dashboard?.continue_learning;
    const level = dashboard?.level;
    const totalXp = dashboard?.user?.xp ?? user?.xp ?? 0;
    const activeCourses = progress.filter((item) => item.course && item.status !== 'completed');
    const completedCourses = progress.filter((item) => item.course && item.status === 'completed');

    function retryLoad() {
        setIsLoading(true);
        setError('');
        setRetry((value) => value + 1);
    }

    return (
        <div className="page-container">
            <PageHeader
                actions={
                    <ButtonLink to="/courses" variant="secondary">
                        Explore courses <Icon name="arrow" />
                    </ButtonLink>
                }
                description="Pick up a new concept, try it in code, and keep your learning path moving."
                eyebrow="Your learning space"
                title={`Welcome back, ${firstName}.`}
            />

            {isLoading ? (
                <div className="dashboard-loading-grid">
                    <LoadingState message="Loading your learning path…" />
                    <LoadingState message="Loading your progress…" />
                </div>
            ) : error ? (
                <ErrorState
                    action={
                        <ButtonLink to="/courses" variant="secondary">
                            Browse courses
                        </ButtonLink>
                    }
                    message={error}
                    onRetry={retryLoad}
                    title="Dashboard unavailable"
                />
            ) : (
                <>
                    <div className="dashboard-overview-grid">
                        <Card className="dashboard-continue-card" padding="lg">
                            <div className="section-heading-row">
                                <div>
                                    <p className="type-mono-label dashboard-card-label">Up next</p>
                                    <h2 className="type-h2">Continue learning</h2>
                                </div>
                                <Link className="text-link" to="/learning">
                                    My Learning <Icon name="arrow" />
                                </Link>
                            </div>

                            {current ? (
                                <div className="continue-hero">
                                    <div className="continue-hero-media">
                                        <img
                                            alt=""
                                            aria-hidden="true"
                                            onError={(event) => {
                                                event.currentTarget.style.display = 'none';
                                            }}
                                            src="/images/courses/python.png"
                                        />
                                    </div>

                                    <div className="continue-hero-progress">
                                        <ProgressBar
                                            ariaLabel="Course progress"
                                            size="sm"
                                            tone={current.progress_percentage === 100 ? 'success' : 'primary'}
                                            value={current.progress_percentage}
                                        />
                                        <span className="continue-hero-percent">{current.progress_percentage}%</span>
                                    </div>

                                    <div className="continue-hero-copy">
                                        <p className="type-mono-label">COURSE</p>
                                        <h3 className="continue-hero-title">{current.course_title}</h3>
                                        <p className="continue-hero-next">
                                            Next exercise:{' '}
                                            {current.challenge_id ? current.challenge_title : current.lesson_title}
                                        </p>
                                        <div className="continue-hero-actions">
                                            <ButtonLink
                                                to={
                                                    current.challenge_id
                                                        ? `/challenges/${current.challenge_id}`
                                                        : `/lessons/${current.lesson_id}`
                                                }
                                            >
                                                Continue Learning <Icon name="arrow" />
                                            </ButtonLink>
                                            <ButtonLink to={`/courses/${current.course_id}`} variant="ghost">
                                                View course
                                            </ButtonLink>
                                        </div>
                                    </div>
                                </div>
                            ) : progress.length > 0 ? (
                                <EmptyState
                                    action={
                                        <ButtonLink to="/courses" variant="secondary">
                                            Explore another course <Icon name="arrow" />
                                        </ButtonLink>
                                    }
                                    description="Your current learning paths are complete. Your progress is saved, so choose another course whenever you are ready for a new concept."
                                    icon="check"
                                    title="Your current learning paths are complete"
                                />
                            ) : (
                                <EmptyState
                                    action={
                                        <ButtonLink to="/courses" variant="secondary">
                                            Browse courses <Icon name="arrow" />
                                        </ButtonLink>
                                    }
                                    description="Choose a course to see its learning path. Your lessons, quests, and progress will show up here as you go."
                                    icon="book"
                                    title="Your first course starts here"
                                />
                            )}
                        </Card>

                        <Card className="dashboard-level-card" padding="lg">
                            <div className="level-hero">
                                <ProgressRing
                                    label={`Level ${level?.level ?? user?.level ?? 1} progress`}
                                    size={104}
                                    stroke={8}
                                    tone="primary"
                                    value={level?.level_progress_percentage ?? 0}
                                >
                                    <Avatar name={displayUser?.name ?? 'Learner'} size="lg" />
                                </ProgressRing>

                                <div className="level-hero-copy">
                                    <p className="level-hero-level">Level {level?.level ?? user?.level ?? 1}</p>
                                    <p className="level-hero-xp">
                                        {totalXp} XP · {level?.xp_to_next_level ?? 100} XP to next level
                                    </p>
                                </div>
                            </div>

                            <p className="dashboard-level-note">
                                {dashboard?.overall_progress_percentage ?? 0}% average course progress ·{' '}
                                {dashboard?.completed_challenges ?? 0} challenges completed.
                            </p>
                        </Card>
                    </div>

                    <section aria-label="Learning statistics" className="dashboard-stats">
                        <Card className="stat-card" padding="md">
                            <span aria-hidden="true" className="stat-icon">
                                <Icon name="chart" />
                            </span>
                            <strong className="stat-value">{dashboard?.overall_progress_percentage ?? 0}%</strong>
                            <span className="stat-label">Average course progress</span>
                        </Card>
                        <Card className="stat-card" padding="md">
                            <span aria-hidden="true" className="stat-icon">
                                <Icon name="book" />
                            </span>
                            <strong className="stat-value">{dashboard?.courses_started ?? 0}</strong>
                            <span className="stat-label">Courses started</span>
                        </Card>
                        <Card className="stat-card" padding="md">
                            <span aria-hidden="true" className="stat-icon">
                                <Icon name="graduation" />
                            </span>
                            <strong className="stat-value">{dashboard?.courses_completed ?? 0}</strong>
                            <span className="stat-label">Courses completed</span>
                        </Card>
                        <Card className="stat-card" padding="md">
                            <span aria-hidden="true" className="stat-icon">
                                <Icon name="code" />
                            </span>
                            <strong className="stat-value">{dashboard?.completed_challenges ?? 0}</strong>
                            <span className="stat-label">Coding quests completed</span>
                        </Card>
                    </section>

                    <div className="dashboard-lower-grid">
                        <Card className="dashboard-courses-card" padding="lg">
                            <div className="section-heading-row">
                                <div>
                                    <p className="type-mono-label dashboard-card-label">Saved progress</p>
                                    <h2 className="type-h2">Active courses</h2>
                                </div>
                                <Link className="text-link" to="/learning">
                                    View all <Icon name="arrow" />
                                </Link>
                            </div>

                            {activeCourses.length > 0 ? (
                                <div className="dashboard-progress-grid">
                                    {activeCourses.slice(0, 4).map((item) => (
                                        <CourseProgressCard
                                            course={item.course}
                                            key={item.id}
                                            progress={item.progress_percentage}
                                            status={item.status}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <EmptyState
                                    action={
                                        <ButtonLink to="/courses" variant="secondary">
                                            Explore courses <Icon name="arrow" />
                                        </ButtonLink>
                                    }
                                    description="Courses appear here once you open one and start learning."
                                    icon="courses"
                                    title="No active courses yet"
                                />
                            )}
                        </Card>

                        <Card className="dashboard-activity-card" padding="lg">
                            <div className="section-heading-row">
                                <div>
                                    <p className="type-mono-label dashboard-card-label">Learning history</p>
                                    <h2 className="type-h2">Recent activity</h2>
                                </div>
                            </div>

                            {completedCourses.length > 0 ? (
                                <div className="dashboard-progress-grid">
                                    {completedCourses.slice(0, 4).map((item) => (
                                        <CourseProgressCard
                                            course={item.course}
                                            key={item.id}
                                            progress={item.progress_percentage}
                                            status={item.status}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <p className="dashboard-inline-empty">
                                    <Icon name="clock" /> No completed courses yet. Finish a learning path and it
                                    will show up here.
                                </p>
                            )}
                        </Card>
                    </div>

                    <Card className="dashboard-achievements-card" padding="lg">
                        <div className="section-heading-row">
                            <div>
                                <p className="type-mono-label dashboard-card-label">Milestones</p>
                                <h2 className="type-h2">Achievement showcase</h2>
                            </div>
                            <Link className="text-link" to="/achievements">
                                View all <Icon name="arrow" />
                            </Link>
                        </div>

                        {dashboard?.achievements?.length ? (
                            <div className="achievement-grid dashboard-achievement-grid">
                                {dashboard.achievements.map((achievement) => (
                                    <AchievementCard achievement={achievement} key={achievement.id} />
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                action={
                                    <ButtonLink to="/achievements" variant="secondary">
                                        View achievement goals <Icon name="arrow" />
                                    </ButtonLink>
                                }
                                description="Complete lessons and coding quests to earn your first milestone."
                                icon="trophy"
                                title="No achievements earned yet"
                            />
                        )}
                    </Card>
                </>
            )}
        </div>
    );
}
