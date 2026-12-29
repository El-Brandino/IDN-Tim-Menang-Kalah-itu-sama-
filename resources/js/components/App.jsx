import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layout/AppLayout.jsx';
import PublicLayout from './layout/PublicLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import RouteErrorBoundary from './RouteErrorBoundary.jsx';
import Icon from './Icon.jsx';
import { ButtonLink } from './ui/Button.jsx';
import EmptyState from './ui/EmptyState.jsx';
import LoadingState from './ui/LoadingState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const AchievementsPage = lazy(() => import('../pages/AchievementsPage.jsx'));
const AuthPage = lazy(() => import('../pages/AuthPage.jsx'));
const ChallengePage = lazy(() => import('../pages/ChallengePage.jsx'));
const CourseCatalog = lazy(() => import('../pages/CourseCatalog.jsx'));
const CourseDetail = lazy(() => import('../pages/CourseDetail.jsx'));
const Dashboard = lazy(() => import('../pages/Dashboard.jsx'));
const LandingPage = lazy(() => import('../pages/LandingPage.jsx'));
const LessonPage = lazy(() => import('../pages/LessonPage.jsx'));
const MyLearningPage = lazy(() => import('../pages/MyLearningPage.jsx'));
const ProfilePage = lazy(() => import('../pages/ProfilePage.jsx'));

function RouteLoading() {
    return (
        <main className="route-state" id="main-content">
            <LoadingState className="route-state-panel" message="Loading page…" />
        </main>
    );
}

function HomeLayout() {
    const { user } = useAuth();

    if (user) {
        return <Navigate replace to="/dashboard" />;
    }

    return <PublicLayout />;
}

function AdaptiveLayout() {
    const { user } = useAuth();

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

    useDocumentTitle('Page not found');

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
            <Suspense fallback={<RouteLoading />}>
                <RouteErrorBoundary>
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
                </RouteErrorBoundary>
            </Suspense>
        </>
    );
}
