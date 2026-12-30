import React from 'react';
import Spinner from './Spinner.jsx';

export default function IconButton({
    children,
    className = '',
    isLoading = false,
    label,
    size = 'md',
    type = /** @type {'button' | 'reset' | 'submit'} */ ('button'),
    variant = 'ghost',
    ...props
}) {
    return (
        <button
            aria-busy={isLoading || undefined}
            aria-label={label}
            className={`icon-btn icon-btn-${variant} icon-btn-${size}${className ? ` ${className}` : ''}`}
            disabled={props.disabled || isLoading}
            title={label}
            type={type}
            {...props}
        >
            {isLoading ? <Spinner size="sm" /> : children}
        </button>
    );
}
