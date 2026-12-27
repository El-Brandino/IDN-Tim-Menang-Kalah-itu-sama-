import React, { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Badge from '../components/ui/Badge.jsx';
import { ButtonLink } from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { apiRequest } from '../api.js';

function languageMark(language = '') {
    return (
        {
            python: 'PY',
            javascript: 'JS',
            'html-css': '</>',
        }[language] ?? language.slice(0, 2).toUpperCase()
    );
}

function formatDate(value) {
    if (!value) {
        return null;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString();
}

export default function MyLearningPage() {
    const [progress, setProgress] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isMounted = true;
        setError('');

        apiRequest('/api/progress')
            .then((response) => {
                if (isMounted) {
                    setProgress(response.data ?? []);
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
    }, [retry]);

    const summary = useMemo(() => {
        const started = progress.length;
        const completed = progress.filter((item) => item.status === 'completed').length;
        const average =
            started > 0
                ? Math.floor(progress.reduce((total, item) => total + (item.progress_percentage ?? 0), 0) / started)
                : 0;

        return { started, completed, average };
    }, [progress]);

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
                description="Every course you have started, with your saved progress from the backend."
                eyebrow="My Learning"
                title="Your learning paths."
            />

            {isLoading ? (
                <LoadingState message="Loading your learning paths…" />
            ) : error ? (
                <ErrorState
                    action={
                        <ButtonLink to="/courses" variant="secondary">
                            Browse courses
                        </ButtonLink>
                    }
                    message={error}
                    onRetry={retryLoad}
                    title="Your learning paths are unavailable"
                />
            ) : progress.length === 0 ? (
                <EmptyState
                    action={
                        <ButtonLink to="/courses">
                            Explore courses <Icon name="arrow" />
                        </ButtonLink>
                    }
                    description="Open a course and complete your first lesson to start tracking progress here."
                    icon="route"
                    title="No courses started yet"
                />
            ) : (
                <>
                    <section aria-label="Learning summary" className="dashboard-stats my-learning-stats">
                        <Card className="stat-card" padding="md">
                            <span aria-hidden="true" className="stat-icon">
                                <Icon name="book" />
                            </span>
                            <strong className="stat-value">{summary.started}</strong>
                            <span className="stat-label">Courses started</span>
                        </Card>
                        <Card className="stat-card" padding="md">
                            <span aria-hidden="true" className="stat-icon">
                                <Icon name="chart" />
                            </span>
                            <strong className="stat-value">{summary.average}%</strong>
                            <span className="stat-label">Average progress</span>
                        </Card>
                        <Card className="stat-card" padding="md">
                            <span aria-hidden="true" className="stat-icon">
                                <Icon name="graduation" />
                            </span>
                            <strong className="stat-value">{summary.completed}</strong>
                            <span className="stat-label">Courses completed</span>
                        </Card>
                    </section>

                    <div className="my-learning-grid">
                        {progress.map((item) => {
                            const completedAt = formatDate(item.completed_at);
                            const completed = item.status === 'completed';

                            return (
                                <Card className="learning-progress-card" key={item.id} padding="lg">
                                    <div className="learning-progress-top">
                                        <span aria-hidden="true" className="course-mark">
                                            {languageMark(item.course?.language)}
                                        </span>
                                        <Badge variant={completed ? 'success' : 'primary'}>
                                            {completed ? 'Completed' : 'In progress'}
                                        </Badge>
                                    </div>
                                    <div>
                                        <h2 className="type-h3">{item.course?.title ?? 'Course'}</h2>
                                        <p className="learning-progress-note">
                                            {completed
                                                ? completedAt
                                                    ? `Completed on ${completedAt}`
                                                    : 'All published lessons and quests are complete.'
                                                : `${item.progress_percentage}% of this learning path complete.`}
                                        </p>
                                    </div>
                                    <ProgressBar
                                        label="Course progress"
                                        showValue
                                        tone={completed ? 'success' : 'primary'}
                                        value={item.progress_percentage}
                                    />
                                    <div className="learning-progress-actions">
                                        <ButtonLink
                                            size="sm"
                                            to={`/courses/${item.course?.id}`}
                                            variant={completed ? 'secondary' : 'primary'}
                                        >
                                            {completed ? 'Review course' : 'Continue course'} <Icon name="arrow" />
                                        </ButtonLink>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
