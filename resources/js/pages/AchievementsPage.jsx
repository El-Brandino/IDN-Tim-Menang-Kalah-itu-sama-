import React, { useMemo } from 'react';
import AchievementCard from '../components/AchievementCard.jsx';
import Icon from '../components/Icon.jsx';
import { ButtonLink } from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';

export default function AchievementsPage() {
    const { data: response, error, isLoading, reload } = useFetch('/api/achievements');
    const achievements = useMemo(() => response?.data ?? [], [response]);

    useDocumentTitle('Achievements');

    const earnedCount = useMemo(
        () => achievements.filter((achievement) => achievement.earned).length,
        [achievements],
    );

    return (
        <div className="page-container">
            <PageHeader
                actions={
                    <ButtonLink to="/courses" variant="secondary">
                        Explore courses <Icon name="arrow" />
                    </ButtonLink>
                }
                description="Earned milestones and the goals still ahead, tracked from your completed lessons and coding quests."
                eyebrow="Learning milestones"
                title="Achievements"
            />

            {isLoading ? (
                <LoadingState message="Loading achievements…" />
            ) : error ? (
                <ErrorState
                    message={error}
                    onRetry={reload}
                    title="Achievements unavailable"
                />
            ) : achievements.length === 0 ? (
                <EmptyState
                    description="Achievement goals will appear here as soon as they are configured."
                    icon="trophy"
                    title="Achievements are being prepared"
                />
            ) : (
                <>
                    <Card className="achievement-summary" padding="md">
                        <div className="achievement-summary-copy">
                            <span aria-hidden="true" className="achievement-summary-icon">
                                <Icon name="trophy" />
                            </span>
                            <div>
                                <p className="type-mono-label">Your milestone progress</p>
                                <h2 className="type-h3">
                                    {earnedCount} of {achievements.length}{' '}
                                    {achievements.length === 1 ? 'achievement' : 'achievements'} earned
                                </h2>
                            </div>
                        </div>
                        <ProgressBar
                            className="achievement-summary-progress"
                            label="Achievements earned"
                            showValue
                            tone={earnedCount === achievements.length ? 'success' : 'primary'}
                            value={achievements.length > 0 ? Math.round((earnedCount / achievements.length) * 100) : 0}
                            valueLabel={`${earnedCount}/${achievements.length}`}
                        />
                    </Card>

                    <div className="achievement-grid">
                        {achievements.map((achievement) => (
                            <AchievementCard achievement={achievement} key={achievement.id} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
