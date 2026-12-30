import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import RouteErrorBoundary from '../RouteErrorBoundary.jsx';
import Sidebar from './Sidebar.jsx';
import TopNavigation from './TopNavigation.jsx';

const SIDEBAR_STORAGE_KEY = 'questline.sidebar.collapsed';

function readCollapsedPreference() {
    try {
        return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
        return false;
    }
}

export default function AppLayout() {
    const [collapsed, setCollapsed] = useState(readCollapsedPreference);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const location = useLocation();

    useEffect(() => {
        setMobileNavOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!mobileNavOpen) {
            return undefined;
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                setMobileNavOpen(false);
            }
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [mobileNavOpen]);

    function toggleCollapsed() {
        setCollapsed((current) => {
            const next = !current;

            try {
                window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
            } catch {
                // The layout still works when storage is unavailable.
            }

            return next;
        });
    }

    return (
        <div
            className={`app-frame${collapsed ? ' is-collapsed' : ''}${mobileNavOpen ? ' is-mobile-open' : ''}`}
        >
            <Sidebar
                collapsed={collapsed}
                onCloseMobile={() => setMobileNavOpen(false)}
                onToggleCollapse={toggleCollapsed}
            />
            <button
                aria-label="Close navigation"
                className="sidebar-overlay"
                onClick={() => setMobileNavOpen(false)}
                tabIndex={-1}
                type="button"
            />
            <div className="app-column">
                <TopNavigation
                    mobileNavOpen={mobileNavOpen}
                    onOpenMobileNav={() => setMobileNavOpen(true)}
                />
                <main className="app-main" id="main-content" tabIndex={-1}>
                    <RouteErrorBoundary>
                        <Outlet />
                    </RouteErrorBoundary>
                </main>
            </div>
        </div>
    );
}
