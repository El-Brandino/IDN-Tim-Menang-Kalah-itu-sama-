import React from 'react';
import Icon from '../Icon.jsx';
import Button from './Button.jsx';

export default function ErrorState({
    action = null,
    children = null,
    className = '',
    icon = 'alert',
    message,
    onRetry = null,
    retryLabel = 'Try again',
    title = 'Something went wrong',
    tone = 'error',
}) {
    return (
        <div
            aria-live="assertive"
            className={`state-panel state-feedback state-${tone}${className ? ` ${className}` : ''}`}
            role="alert"
        >
            <span aria-hidden="true" className="state-icon">
                <Icon name={icon} />
            </span>
            <div className="state-copy">
                <h2>{title}</h2>
                {message && <p>{message}</p>}
            </div>
            {(onRetry || action || children) && (
                <div className="state-actions">
                    {onRetry && (
                        <Button onClick={onRetry} variant="secondary">
                            <Icon name="refresh" /> {retryLabel}
                        </Button>
                    )}
                    {action}
                    {children}
                </div>
            )}
        </div>
    );
}
