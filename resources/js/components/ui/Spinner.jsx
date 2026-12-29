import React from 'react';

export default function Spinner({ size = 'md', className = '' }) {
    return <span aria-hidden="true" className={`spinner spinner-${size}${className ? ` ${className}` : ''}`} />;
}
