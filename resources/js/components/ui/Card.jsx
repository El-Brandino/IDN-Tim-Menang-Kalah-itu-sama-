import React from 'react';

export default function Card({
    as: Component = 'section',
    children,
    className = '',
    padding = 'md',
    variant = 'default',
    ...props
}) {
    return (
        <Component
            className={`card card-${variant} card-pad-${padding}${className ? ` ${className}` : ''}`}
            {...props}
        >
            {children}
        </Component>
    );
}
