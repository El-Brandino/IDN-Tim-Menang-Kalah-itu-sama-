import React from 'react';

export default function Brand({ className = '' }) {
    return (
        <span className={`brand${className ? ` ${className}` : ''}`}>
            <img alt="" aria-hidden="true" className="brand-logo" src="/images/logo.png" />
            <span className="brand-name">QuestLine</span>
        </span>
    );
}
