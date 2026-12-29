import React from 'react';
import { Link } from 'react-router-dom';
import Spinner from './Spinner.jsx';

export function buttonClassName({ variant = 'primary', size = 'md', className = '' } = {}) {
    return ['btn', `btn-${variant}`, `btn-${size}`, className].filter(Boolean).join(' ');
}

export default function Button({
    children,
    className = '',
    disabled = false,
    isLoading = false,
    loadingLabel = null,
    size = 'md',
    type = /** @type {'button' | 'reset' | 'submit'} */ ('button'),
    variant = 'primary',
    ...props
}) {
    return (
        <button
            aria-busy={isLoading || undefined}
            className={buttonClassName({ variant, size, className })}
            disabled={disabled || isLoading}
            type={type}
            {...props}
        >
            {isLoading ? (
                <>
                    <Spinner size="sm" />
                    <span>{loadingLabel ?? children}</span>
                </>
            ) : (
                children
            )}
        </button>
    );
}

export function ButtonLink({ children, className = '', size = 'md', to, variant = 'primary', ...props }) {
    return (
        <Link className={buttonClassName({ variant, size, className })} to={to} {...props}>
            {children}
        </Link>
    );
}
