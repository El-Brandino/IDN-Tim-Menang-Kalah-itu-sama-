import React, { useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import AuthPage from '../pages/AuthPage.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import CourseCatalog from '../pages/CourseCatalog.jsx';
import CourseDetail from '../pages/CourseDetail.jsx';
import LessonPage from '../pages/LessonPage.jsx';
import ChallengePage from '../pages/ChallengePage.jsx';
import ProfilePage from '../pages/ProfilePage.jsx';
import AchievementsPage from '../pages/AchievementsPage.jsx';

function Navigation() {
    const { user, isLoading, logout } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');

    async function signOut() {
        setError('');

        try {
            await logout();
            navigate('/login');
        } catch (requestError) {
            setError(requestError.message);
        }
    }

    return (
        <>
            <header className="topbar">
                <div className="topbar-inner">
                    <NavLink aria-label="QuestLine dashboard" to="/dashboard"><Brand /></NavLink>
                    <nav aria-label="Main navigation" className="primary-nav">
                        <NavLink className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`} end to="/dashboard">
                            <Icon name="home" /> Dashboard
                        </NavLink>
                        <NavLink className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`} to="/courses">
                            <Icon name="courses" /> Courses
                        </NavLink>
                        {user && <NavLink className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`} to="/achievements">Achievements</NavLink>}
                    </nav>
                    <div className="profile-chip">
                        {user ? (
                            <>
                                <span aria-hidden="true" className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                                <span className="profile-name">{user.name}</span>
                                <Link className="nav-link profile-nav-link" to="/profile">Profile</Link>
                                <button className="sign-out-button" disabled={isLoading} onClick={signOut} type="button">Sign out</button>
                            </>
                        ) : (
                            <>
                                <Link className="nav-link auth-nav-link" to="/login">Sign in</Link>
                                <Link className="button-primary nav-register" to="/register">Create account</Link>
                            </>
                        )}
                    </div>
                </div>
            </header>
            {error && <div aria-live="polite" className="nav-error">{error}</div>}
        </>
    );
}

function Footer() {
    return (
        <footer className="site-footer">
            <span><strong>QuestLine</strong> · Learn a concept. Write real code. Solve the quest.</span>
            <span>Made for the next step.</span>
        </footer>
    );
}

function NotFound() {
    return (
        <main className="page-wrap">
            <span className="eyebrow"><span className="eyebrow-dot" /> Page not found</span>
            <h1 className="page-title">This path ends here.</h1>
            <p className="page-subtitle">Head back to your dashboard and choose where to go next.</p>
            <NavLink className="button-primary" style={{ marginTop: 22 }} to="/dashboard">Go to dashboard <Icon name="arrow" /></NavLink>
        </main>
    );
}

export default function App() {
    const location = useLocation();
    const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

    return (
        <div className="app-shell">
            {!isAuthPage && <Navigation />}
            <Routes>
                <Route element={<Navigate replace to="/dashboard" />} path="/" />
                <Route element={<ProtectedRoute><Dashboard /></ProtectedRoute>} path="/dashboard" />
                <Route element={<CourseCatalog />} path="/courses" />
                <Route element={<CourseDetail />} path="/courses/:slug" />
                <Route element={<ProtectedRoute><LessonPage /></ProtectedRoute>} path="/lessons/:lessonId" />
                <Route element={<ProtectedRoute><ChallengePage /></ProtectedRoute>} path="/challenges/:challengeId" />
                <Route element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} path="/profile" />
                <Route element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} path="/achievements" />
                <Route element={<AuthPage mode="login" />} path="/login" />
                <Route element={<AuthPage mode="register" />} path="/register" />
                <Route element={<NotFound />} path="*" />
            </Routes>
            <Footer />
        </div>
    );
}
