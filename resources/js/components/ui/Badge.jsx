import React from 'react';

export default function Badge({ children, className = '', icon = null, variant = 'neutral' }) {
    return (
        <span className={`badge badge-${variant}${className ? ` ${className}` : ''}`}>
            {icon}
            {children}
        </span>
    );
}
