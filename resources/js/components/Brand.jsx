import React from 'react';
import Icon from './Icon.jsx';

export default function Brand({ className = '' }) {
    return (
        <span className={`brand${className ? ` ${className}` : ''}`}>
            <span aria-hidden="true" className="brand-mark">
                <Icon name="spark" />
            </span>
            <span className="brand-name">QuestLine</span>
        </span>
    );
}
