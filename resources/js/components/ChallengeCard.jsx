import React from 'react';
import Icon from './Icon.jsx';
import Badge from './ui/Badge.jsx';
import { ButtonLink } from './ui/Button.jsx';

export default function ChallengeCard({ challenge, index = 0, total = 1 }) {
    const completed = Boolean(challenge.completed);

    return (
        <article className={`challenge-card card card-pad-sm${completed ? ' is-completed' : ''}`}>
            <div className="challenge-card-main">
                <span aria-hidden="true" className={`challenge-card-icon${completed ? ' is-completed' : ''}`}>
                    <Icon name={completed ? 'check' : 'code'} />
                </span>
                <div className="challenge-card-copy">
                    <div className="challenge-card-meta">
                        {total > 1 && <span className="type-mono-label">Quest {index + 1} of {total}</span>}
                        <Badge variant={completed ? 'success' : 'primary'}>
                            {completed ? 'Completed' : 'Required quest'}
                        </Badge>
                    </div>
                    <h3 className="challenge-card-title">{challenge.title}</h3>
                    <p className="challenge-card-note">
                        {completed
                            ? 'Quest completed. Replay it any time to practice.'
                            : 'Solve this coding quest to complete the lesson.'}
                    </p>
                </div>
            </div>
            <ButtonLink
                aria-label={`${completed ? 'Replay' : 'Start'} coding quest: ${challenge.title}`}
                size="sm"
                to={`/challenges/${challenge.id}`}
                variant={completed ? 'secondary' : 'primary'}
            >
                {completed ? 'Replay quest' : 'Start quest'} <Icon name="arrow" />
            </ButtonLink>
        </article>
    );
}
