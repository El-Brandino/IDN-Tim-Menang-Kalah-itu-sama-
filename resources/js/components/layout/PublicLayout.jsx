import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import Brand from '../Brand.jsx';
import Icon from '../Icon.jsx';
import RouteErrorBoundary from '../RouteErrorBoundary.jsx';
import { buttonClassName } from '../ui/Button.jsx';

export default function PublicLayout() {
    return (
        <div className="public-shell">
            <header className="public-header">
                <div className="public-header-inner">
                    <Link aria-label="QuestLine home" className="public-brand" to="/">
                        <Brand />
                    </Link>
                    <nav aria-label="Public navigation" className="public-nav">
                        <Link className="public-nav-link public-nav-secondary" to="/#process">
                            How it works
                        </Link>
                        <Link className="public-nav-link public-nav-secondary" to="/#paths">
                            Learning paths
                        </Link>
                        <Link className="public-nav-link public-nav-secondary" to="/#puzzles">
                            Coding quests
                        </Link>
                        <NavLink
                            className={({ isActive }) => `public-nav-link${isActive ? ' is-active' : ''}`}
                            to="/courses"
                        >
                            Courses
                        </NavLink>
                    </nav>
                    <div className="public-header-actions">
                        <Link className={buttonClassName({ variant: 'ghost', size: 'sm' })} to="/login">
                            Sign in
                        </Link>
                        <Link className={buttonClassName({ variant: 'primary', size: 'sm' })} to="/register">
                            Start Learning
                        </Link>
                    </div>
                </div>
            </header>

            <main className="public-main" id="main-content" tabIndex={-1}>
                <RouteErrorBoundary>
                    <Outlet />
                </RouteErrorBoundary>
            </main>

            <footer className="public-footer">
                <div className="public-footer-inner">
                    <div className="public-footer-brand">
                        <Link aria-label="QuestLine home" to="/">
                            <Brand />
                        </Link>
                        <p>Learn a Concept. Write Real Code. Solve the Quest.</p>
                    </div>
                    <nav aria-label="Footer navigation" className="public-footer-links">
                        <Link to="/courses">Explore courses</Link>
                        <Link to="/login">Sign in</Link>
                        <Link to="/register">
                            Start Learning <Icon name="arrow" />
                        </Link>
                    </nav>
                </div>
                <div className="public-footer-bottom">
                    <span>© {new Date().getFullYear()} QuestLine</span>
                    <span>Built for learning by doing.</span>
                </div>
            </footer>
        </div>
    );
}
