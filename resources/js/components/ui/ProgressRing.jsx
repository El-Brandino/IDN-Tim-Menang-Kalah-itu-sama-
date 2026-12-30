import React from 'react';

export default function ProgressRing({
    children,
    className = '',
    label,
    size = 48,
    stroke = 5,
    tone = 'primary',
    value = 0,
}) {
    const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;

    return (
        <span
            aria-label={label ?? `${Math.round(safeValue)}% complete`}
            className={`progress-ring progress-ring-${tone}${className ? ` ${className}` : ''}`}
            role="img"
            style={{ height: size, width: size }}
        >
            <svg aria-hidden="true" height={size} width={size}>
                <circle className="progress-ring-track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} />
                <circle
                    className="progress-ring-fill"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (safeValue / 100) * circumference}
                    strokeWidth={stroke}
                />
            </svg>
            <span className="progress-ring-center">{children ?? `${Math.round(safeValue)}%`}</span>
        </span>
    );
}
