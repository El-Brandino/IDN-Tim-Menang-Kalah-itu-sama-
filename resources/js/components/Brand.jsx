import React from 'react';
import Icon from './Icon.jsx';

export default function Brand() {
    return (
        <span className="brand">
            <span className="brand-mark"><Icon name="spark" /></span>
            <span>QuestLine</span>
        </span>
    );
}
