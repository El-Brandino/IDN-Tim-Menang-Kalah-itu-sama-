import React from 'react';
import { Link } from 'react-router-dom';
import Badge from './ui/Badge.jsx';
import Icon from './Icon.jsx';

function challengeSummary(challenges) {
    if (challenges.length === 0) {
        return null;
    }

    const completed = challenges.filter((challenge) => challenge.completed).length;

    if (challenges.length === 1) {
        return completed === 1 ? 'Coding quest completed' : '1 coding quest';
    }

    return `${completed}/${challenges.length} coding quests completed`;
}

export default function LessonItem({ lesson, number }) {
    const challenges = lesson.challenges ?? (lesson.challenge ? [lesson.challenge] : []);
    const locked = Boolean(lesson.locked);
    const completed = Boolean(lesson.completed);
    const summary = challengeSummary(challenges);
    const indexLabel = String(number ?? lesson.order_number ?? 0).padStart(2, '0');

    const body = (
        <>
            <span
                aria-hidden="true"
                className={`lesson-item-marker${locked ? ' is-locked' : completed ? ' is-completed' : ''}`}
            >
                {locked ? <Icon name="lock" /> : completed ? <Icon name="check" /> : indexLabel}
            </span>
            <div className="lesson-item-copy">
                <div className="lesson-item-title-row">
                    <h3 className="lesson-item-title">{lesson.title}</h3>
                    {locked ? (
                        <Badge variant="outline">Locked</Badge>
                    ) : completed ? (
                        <Badge variant="success">Done</Badge>
                    ) : (
                        <Badge variant="primary">Available</Badge>
                    )}
                    {!locked && (
                        <Badge className="lesson-item-xp" icon={<Icon name="bolt" />} variant="neutral">
                            10 XP
                        </Badge>
                    )}
                </div>
                <p className="lesson-item-note">
                    {locked
                        ? 'Complete the previous lesson to unlock this one.'
                        : lesson.learning_objective}
                </p>
                {challenges.length > 0 && !locked && (
                    <div className="lesson-item-challenges">
                        <span className="lesson-item-challenge-summary">
                            <Icon name="code" /> {summary}
                        </span>
                        <span className="lesson-item-challenge-pills">
                            {challenges.map((challenge) => (
                                <span
                                    className={`lesson-challenge-pill${challenge.completed ? ' is-completed' : ''}`}
                                    key={challenge.id}
                                >
                                    <Icon name={challenge.completed ? 'check' : 'code'} />
                                    {challenge.title}
                                </span>
                            ))}
                        </span>
                    </div>
                )}
            </div>
            {!locked && (
                <span aria-hidden="true" className="lesson-item-arrow">
                    <Icon name="chevron-right" />
                </span>
            )}
        </>
    );

    if (locked) {
        return (
            <li>
                <div aria-disabled="true" className="lesson-item lesson-item-locked">
                    {body}
                </div>
            </li>
        );
    }

    return (
        <li>
            <Link className={`lesson-item lesson-item-link${completed ? ' is-completed' : ''}`} to={`/lessons/${lesson.id}`}>
                {body}
            </Link>
        </li>
    );
}
