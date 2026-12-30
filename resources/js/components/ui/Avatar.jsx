import React from 'react';

export default function Avatar({ className = '', name = '', size = 'md' }) {
    const initial = name.trim().slice(0, 1).toUpperCase() || '?';

    return (
        <span aria-hidden="true" className={`avatar avatar-${size}${className ? ` ${className}` : ''}`}>
            {initial}
        </span>
    );
}
