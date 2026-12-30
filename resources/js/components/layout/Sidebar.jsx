import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Brand from '../Brand.jsx';
import Icon from '../Icon.jsx';
import Avatar from '../ui/Avatar.jsx';
import IconButton from '../ui/IconButton.jsx';
import Spinner from '../ui/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const learnLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: 'home', end: true },
    { to: '/courses', label: 'Explore Courses', icon: 'compass' },
    { to: '/learning', label: 'My Learning', icon: 'route', match: ['/learning', '/lessons', '/challenges'] },
];

const accountLinks = [
    { to: '/achievements', label: 'Achievements', icon: 'trophy' },
    { to: '/profile', label: 'Profile', icon: 'user' },
];

function isItemActive(pathname, item) {
    if (item.match) {
        return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
    }

    if (item.end) {
        return pathname === item.to;
    }

    return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function SidebarLink({ collapsed, item, pathname }) {
    const active = isItemActive(pathname, item);

    return (
        <li>
            <Link
                aria-current={active ? 'page' : undefined}
                className={`sidebar-link${active ? ' is-active' : ''}`}
                title={collapsed ? item.label : undefined}
                to={item.to}
            >
                <Icon className="sidebar-link-icon" name={item.icon} />
                <span className="sidebar-label">{item.label}</span>
            </Link>
        </li>
    );
}

export default function Sidebar({ collapsed = false, onCloseMobile, onToggleCollapse }) {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [signOutError, setSignOutError] = useState('');

    async function signOut() {
        setSignOutError('');
        setIsSigningOut(true);

        try {
            await logout();
            navigate('/login', { replace: true });
        } catch (requestError) {
            setSignOutError(requestError.message);
        } finally {
            setIsSigningOut(false);
        }
    }

    return (
        <aside aria-label="Application navigation" className="sidebar" id="app-sidebar">
            <div className="sidebar-header">
                <Link aria-label="QuestLine dashboard" className="sidebar-brand" to="/dashboard">
                    <Brand />
                </Link>
                <IconButton
                    className="sidebar-collapse-button"
                    label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    onClick={onToggleCollapse}
                    size="sm"
                >
                    <Icon name="sidebar" />
                </IconButton>
                <IconButton className="sidebar-mobile-close" label="Close navigation" onClick={onCloseMobile} size="sm">
                    <Icon name="close" />
                </IconButton>
            </div>

            <nav aria-label="Primary" className="sidebar-nav">
                <p className="sidebar-section-label">Learn</p>
                <ul className="sidebar-link-list">
                    {learnLinks.map((item) => (
                        <SidebarLink collapsed={collapsed} item={item} key={item.to} pathname={location.pathname} />
                    ))}
                </ul>

                <p className="sidebar-section-label">Account</p>
                <ul className="sidebar-link-list">
                    {accountLinks.map((item) => (
                        <SidebarLink collapsed={collapsed} item={item} key={item.to} pathname={location.pathname} />
                    ))}
                </ul>
            </nav>

            <div className="sidebar-footer">
                {signOutError && (
                    <p className="sidebar-error" role="alert">
                        {signOutError}
                    </p>
                )}
                <div className="sidebar-account">
                    <Avatar name={user?.name ?? ''} size="sm" />
                    <div className="sidebar-account-copy">
                        <span className="sidebar-account-name">{user?.name}</span>
                        <span className="sidebar-account-email">{user?.email}</span>
                    </div>
                </div>
                <button
                    className="sidebar-signout"
                    disabled={isSigningOut}
                    onClick={signOut}
                    title={collapsed ? 'Sign out' : undefined}
                    type="button"
                >
                    {isSigningOut ? <Spinner size="sm" /> : <Icon name="logout" />}
                    <span className="sidebar-label">{isSigningOut ? 'Signing out…' : 'Sign out'}</span>
                </button>
            </div>
        </aside>
    );
}
