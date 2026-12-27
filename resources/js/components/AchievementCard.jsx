import React from 'react';
import Badge from './ui/Badge.jsx';
import Icon from './Icon.jsx';

function formatDate(value) {
    if (!value) {
        return null;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString();
}

export default function AchievementCard({ achievement }) {
    const earned = Boolean(achievement.earned);
    const criteria = (achievement.criteria ?? '').replace(/_/g, ' ');
    const earnedAt = formatDate(achievement.earned_at);

    return (
        <article className={`achievement-card card${earned ? ' is-earned' : ' is-locked'}`}>
            <div className="achievement-card-top">
                <span aria-hidden="true" className={`achievement-icon${earned ? ' is-earned' : ''}`}>
                    <Icon name={earned ? 'trophy' : 'lock'} />
                </span>
                <Badge icon={<Icon name={earned ? 'check' : 'lock'} />} variant={earned ? 'success' : 'outline'}>
                    {earned ? 'Earned' : 'Locked'}
                </Badge>
            </div>
            <div className="achievement-card-body">
                <h2>{achievement.name}</h2>
                <p>{achievement.description}</p>
            </div>
            <div className="achievement-card-footer">
                <span className="achievement-goal">
                    Goal: {achievement.threshold} {criteria}
                </span>
                {earnedAt && <span className="achievement-date">Unlocked {earnedAt}</span>}
            </div>
        </article>
    );
}
