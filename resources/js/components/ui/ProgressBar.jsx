import React from 'react';

export default function ProgressBar({
    ariaLabel = null,
    className = '',
    label = null,
    showValue = false,
    size = 'md',
    tone = 'primary',
    value = 0,
    valueLabel = null,
}) {
    const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

    return (
        <div className={`progress-group${className ? ` ${className}` : ''}`}>
            {(label || showValue) && (
                <div className="progress-meta">
                    {label && <span>{label}</span>}
                    {showValue && <span>{valueLabel ?? `${safeValue}%`}</span>}
                </div>
            )}
            <div
                aria-label={ariaLabel ?? label ?? 'Progress'}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={safeValue}
                className={`progress progress-${size}`}
                role="progressbar"
            >
                <span className={`progress-fill progress-fill-${tone}`} style={{ width: `${safeValue}%` }} />
            </div>
        </div>
    );
}
