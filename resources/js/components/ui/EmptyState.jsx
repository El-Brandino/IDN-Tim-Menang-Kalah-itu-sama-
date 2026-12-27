import React from 'react';
import Icon from '../Icon.jsx';

export default function EmptyState({ action = null, className = '', description, icon = 'info', title }) {
    return (
        <div className={`empty-state${className ? ` ${className}` : ''}`}>
            <span aria-hidden="true" className="empty-state-icon">
                <Icon name={icon} />
            </span>
            <div className="empty-state-copy">
                <h2>{title}</h2>
                {description && <p>{description}</p>}
            </div>
            {action && <div className="empty-state-action">{action}</div>}
        </div>
    );
}
