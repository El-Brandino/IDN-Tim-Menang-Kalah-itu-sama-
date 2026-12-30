import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../Icon.jsx';
import Avatar from '../ui/Avatar.jsx';
import IconButton from '../ui/IconButton.jsx';
import LevelIndicator from '../ui/LevelIndicator.jsx';
import XPIndicator from '../ui/XPIndicator.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

function resolvePageContext(pathname) {
    if (pathname === '/dashboard') {
        return { section: 'Learn', page: 'Dashboard' };
    }

    if (pathname === '/courses') {
        return { section: 'Learn', page: 'Explore Courses' };
    }

    if (pathname.startsWith('/courses/')) {
        return { section: 'Explore Courses', page: 'Course details' };
    }

    if (pathname === '/learning') {
        return { section: 'Learn', page: 'My Learning' };
    }

    if (pathname.startsWith('/lessons/')) {
        return { section: 'My Learning', page: 'Lesson' };
    }

    if (pathname.startsWith('/challenges/')) {
        return { section: 'My Learning', page: 'Coding Quest' };
    }

    if (pathname === '/achievements') {
        return { section: 'Account', page: 'Achievements' };
    }

    if (pathname === '/profile') {
        return { section: 'Account', page: 'Profile' };
    }

    return { section: 'QuestLine', page: 'Page' };
}

export default function TopNavigation({ mobileNavOpen = false, onOpenMobileNav }) {
    const { user } = useAuth();
    const location = useLocation();
    const context = resolvePageContext(location.pathname);

    return (
        <header className="topnav">
            <div className="topnav-left">
                <IconButton
                    aria-controls="app-sidebar"
                    aria-expanded={mobileNavOpen}
                    className="topnav-menu-button"
                    label="Open navigation"
                    onClick={onOpenMobileNav}
                >
                    <Icon name="menu" />
                </IconButton>
                <div className="topnav-context">
                    <span className="topnav-context-section">{context.section}</span>
                    <Icon className="topnav-context-separator" name="chevron-right" />
                    <span className="topnav-context-page">{context.page}</span>
                </div>
            </div>

            <div className="topnav-right">
                <div className="topnav-stats">
                    <XPIndicator compact xp={user?.xp ?? 0} />
                    <LevelIndicator compact level={user?.level ?? 1} />
                </div>
                <Link
                    aria-label={`Open profile for ${user?.name ?? 'learner'}`}
                    className="topnav-profile"
                    to="/profile"
                >
                    <Avatar name={user?.name ?? ''} size="sm" />
                    <span className="topnav-profile-name">{user?.name}</span>
                </Link>
            </div>
        </header>
    );
}
