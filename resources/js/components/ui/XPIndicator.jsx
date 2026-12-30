import React from 'react';
import Icon from '../Icon.jsx';

export default function XPIndicator({ className = '', compact = false, xp = 0 }) {
    return (
        <span
            aria-label={`${xp} experience points`}
            className={`xp-indicator${compact ? ' xp-indicator-compact' : ''}${className ? ` ${className}` : ''}`}
        >
            <Icon name="bolt" />
            <span className="xp-indicator-value">{xp}</span>
            <span className="xp-indicator-unit">XP</span>
        </span>
    );
}
