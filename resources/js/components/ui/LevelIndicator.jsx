import React from 'react';

export default function LevelIndicator({ className = '', compact = false, level = 1 }) {
    return (
        <span
            aria-label={`Level ${level}`}
            className={`level-indicator${compact ? ' level-indicator-compact' : ''}${className ? ` ${className}` : ''}`}
        >
            <span className="level-indicator-label">{compact ? 'Lv' : 'Level'}</span>
            <span className="level-indicator-value">{level}</span>
        </span>
    );
}
