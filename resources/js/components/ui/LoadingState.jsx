import React from 'react';
import Spinner from './Spinner.jsx';

export default function LoadingState({ className = '', compact = false, message = 'Loading…' }) {
    return (
        <div
            aria-live="polite"
            className={`state-panel state-loading${compact ? ' state-compact' : ''}${className ? ` ${className}` : ''}`}
            role="status"
        >
            <Spinner />
            <p>{message}</p>
        </div>
    );
}
