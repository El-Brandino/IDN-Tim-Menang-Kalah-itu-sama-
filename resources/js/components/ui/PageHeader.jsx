import React from 'react';
import Breadcrumbs from './Breadcrumbs.jsx';

export default function PageHeader({ actions = null, breadcrumbs = null, className = '', description = null, eyebrow = null, title }) {
    return (
        <header className={`page-header${className ? ` ${className}` : ''}`}>
            {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
            <div className="page-header-main">
                <div className="page-header-copy">
                    {eyebrow && (
                        <p className="eyebrow">
                            <span className="eyebrow-dot" />
                            {eyebrow}
                        </p>
                    )}
                    <h1 className="page-title">{title}</h1>
                    {description && <p className="page-subtitle">{description}</p>}
                </div>
                {actions && <div className="page-header-actions">{actions}</div>}
            </div>
        </header>
    );
}
