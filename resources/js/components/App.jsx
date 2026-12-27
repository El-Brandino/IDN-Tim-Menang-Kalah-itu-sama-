import React from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AppLayout from './layout/AppLayout.jsx';
import PublicLayout from './layout/PublicLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Icon from './Icon.jsx';
import { ButtonLink } from './ui/Button.jsx';
import EmptyState from './ui/EmptyState.jsx';
import LoadingState from './ui/LoadingState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import AchievementsPage from '../pages/AchievementsPage.jsx';
import AuthPage from '../pages/AuthPage.jsx';
import ChallengePage from '../pages/ChallengePage.jsx';
import CourseCatalog from '../pages/CourseCatalog.jsx';
import CourseDetail from '../pages/CourseDetail.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import LandingPage from '../pages/LandingPage.jsx';
import LessonPage from '../pages/LessonPage.jsx';
import MyLearningPage from '../pages/MyLearningPage.jsx';
import ProfilePage from '../pages/ProfilePage.jsx';

function RouteLoading() {
    return (
        <main className="route-state" id="main-content">
            <LoadingState className="route-state-panel" message="Checking your session…" />
        </main>
    );
}

function HomeLayout() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <RouteLoading />;
    }

    if (user) {
        return <Navigate replace to="/dashboard" />;
    }

    return <PublicLayout />;
}

function AdaptiveLayout() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <RouteLoading />;
    }

    return user ? <AppLayout /> : <PublicLayout />;
}

function ProtectedLayout() {
    return (
        <ProtectedRoute>
            <AppLayout />
        </ProtectedRoute>
    );
}

function NotFound() {
    const { user } = useAuth();

    return (
        <div className="page-container page-container-narrow">
            <EmptyState
                action={
                    <ButtonLink to={user ? '/dashboard' : '/'} variant="primary">
                        {user ? 'Go to dashboard' : 'Back to home'} <Icon name="arrow" />
                    </ButtonLink>
                }
                description={
                    user
                        ? 'Head back to your dashboard and choose where to go next.'
                        : 'Head back to the home page to explore QuestLine and its learning paths.'
                }
                icon="compass"
                title="This path ends here."
            />
        </div>
    );
}

export default function App() {
    return (
        <>
            <a className="skip-link" href="#main-content">
                Skip to content
            </a>
            <Routes>
                <Route element={<HomeLayout />}>
                    <Route element={<LandingPage />} index />
                </Route>

                <Route element={<AdaptiveLayout />}>
                    <Route element={<CourseCatalog />} path="/courses" />
                    <Route element={<CourseDetail />} path="/courses/:slug" />
                    <Route element={<NotFound />} path="*" />
                </Route>

                <Route element={<ProtectedLayout />}>
                    <Route element={<Dashboard />} path="/dashboard" />
                    <Route element={<MyLearningPage />} path="/learning" />
                    <Route element={<LessonPage />} path="/lessons/:lessonId" />
                    <Route element={<ChallengePage />} path="/challenges/:challengeId" />
                    <Route element={<AchievementsPage />} path="/achievements" />
                    <Route element={<ProfilePage />} path="/profile" />
                </Route>

                <Route element={<AuthPage mode="login" />} path="/login" />
                <Route element={<AuthPage mode="register" />} path="/register" />
            </Routes>
        </>
    );
}
