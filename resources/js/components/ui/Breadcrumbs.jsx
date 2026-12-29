import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';

export default function Breadcrumbs({ items = [], className = '' }) {
    if (items.length === 0) {
        return null;
    }

    return (
        <nav aria-label="Breadcrumb" className={`breadcrumbs${className ? ` ${className}` : ''}`}>
            <ol>
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;

                    return (
                        <li key={`${item.label}-${index}`}>
                            {item.to && !isLast ? (
                                <Link to={item.to}>{item.label}</Link>
                            ) : (
                                <span aria-current={isLast ? 'page' : undefined}>{item.label}</span>
                            )}
                            {!isLast && <Icon className="breadcrumb-separator" name="chevron-right" />}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
