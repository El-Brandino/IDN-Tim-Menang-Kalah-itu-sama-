import React from 'react';

export default function StatusIndicator({ children, className = '', pulse = false, tone = 'neutral' }) {
    return (
        <span className={`status status-${tone}${pulse ? ' status-pulse' : ''}${className ? ` ${className}` : ''}`}>
            <span aria-hidden="true" className="status-dot" />
            <span>{children}</span>
        </span>
    );
}
