import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import ChapterAccordion from '../components/ChapterAccordion.jsx';
import Icon from '../components/Icon.jsx';
import Badge from '../components/ui/Badge.jsx';
import Breadcrumbs from '../components/ui/Breadcrumbs.jsx';
import Button, { ButtonLink } from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { apiRequest } from '../api.js';

function titleCase(value = '') {
    return value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function CourseDetail() {
    const { slug: courseId } = useParams();
    const [course, setCourse] = useState(null);
    const [chapters, setChapters] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isMounted = true;
        setError('');

        Promise.all([
            apiRequest(`/api/courses/${courseId}`),
            apiRequest(`/api/courses/${courseId}/chapters`),
        ])
            .then(([courseResponse, chapterResponse]) => {
                if (isMounted) {
                    setCourse(courseResponse.data);
                    setChapters(chapterResponse.data ?? []);
                }
            })
            .catch((requestError) => {
                if (isMounted) {
                    setError(requestError.message);
                }
            })
            .finally(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [courseId, retry]);

    const lessons = useMemo(() => chapters.flatMap((chapter) => chapter.lessons ?? []), [chapters]);
    const objectives = useMemo(
        () => [...new Set(lessons.map((lesson) => lesson.learning_objective).filter(Boolean))],
        [lessons],
    );

    function retryLoad() {
        setIsLoading(true);
        setError('');
        setRetry((value) => value + 1);
    }

    if (isLoading) {
        return (
            <div className="page-container">
                <Breadcrumbs items={[{ label: 'Explore Courses', to: '/courses' }, { label: 'Course details' }]} />
                <LoadingState message="Loading course details…" />
            </div>
        );
    }

    if (error || !course) {
        return (
            <div className="page-container">
                <Breadcrumbs items={[{ label: 'Explore Courses', to: '/courses' }, { label: 'Course details' }]} />
                <ErrorState
                    action={
                        <ButtonLink to="/courses" variant="secondary">
                            <Icon name="back" /> All courses
                        </ButtonLink>
                    }
                    message={error || 'This course could not be found.'}
                    onRetry={retryLoad}
                    title="Course unavailable"
                />
            </div>
        );
    }

    const nextLesson = lessons.find((lesson) => !lesson.locked && !lesson.completed) ?? null;
    const firstUnlockedLesson = lessons.find((lesson) => !lesson.locked) ?? null;
    const allCompleted = lessons.length > 0 && lessons.every((lesson) => lesson.completed);
    const percentage = course.progress_percentage ?? 0;
    const hasProgress = course.progress_percentage !== null && course.progress_percentage !== undefined;
    const available = course.status === 'available';

    return (
        <div className="page-container">
            <Breadcrumbs
                items={[{ label: 'Explore Courses', to: '/courses' }, { label: course.title }]}
            />

            <Card className="course-hero" padding="lg">
                <div className="course-hero-top">
                    <span aria-hidden="true" className="course-mark course-mark-lg">
                        {course.mark}
                    </span>
                    <div className="course-hero-copy">
                        <p className="eyebrow">
                            <span className="eyebrow-dot" />
                            {titleCase(course.language)} · {titleCase(course.difficulty)}
                        </p>
                        <h1 className="page-title">{course.title}</h1>
                    </div>
                    <div className="course-hero-badges">
                        <Badge variant={available ? 'success' : 'outline'}>
                            {available ? 'Available' : 'Coming soon'}
                        </Badge>
                        {available && (
                            <Badge variant={course.challenges_available ? 'primary' : 'neutral'}>
                                {course.challenges_available ? 'Coding quests available' : 'Lessons only'}
                            </Badge>
                        )}
                    </div>
                </div>

                <p className="course-hero-description">{course.description}</p>

                {hasProgress && (
                    <ProgressBar
                        className="course-hero-progress"
                        label="Your course progress"
                        showValue
                        tone={percentage === 100 ? 'success' : 'primary'}
                        value={percentage}
                    />
                )}
            </Card>

            <div className="detail-layout">
                <div className="detail-main">
                    {objectives.length > 0 && (
                        <Card className="objectives-card" padding="lg">
                            <p className="type-mono-label dashboard-card-label">Course outcomes</p>
                            <h2 className="type-h2">What you&apos;ll learn</h2>
                            <ul className="objective-list">
                                {objectives.map((objective) => (
                                    <li key={objective}>
                                        <Icon name="check" />
                                        <span>{objective}</span>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}

                    <Card className="learning-path-card" padding="lg">
                        <div className="section-heading-row">
                            <div>
                                <p className="type-mono-label dashboard-card-label">Step by step</p>
                                <h2 className="type-h2" id="path-heading">
                                    Learning path
                                </h2>
                            </div>
                            <span className="path-summary">
                                {course.lessons_count} {course.lessons_count === 1 ? 'lesson' : 'lessons'} ·{' '}
                                {hasProgress ? `${percentage}% complete` : 'Preview the path'}
                            </span>
                        </div>

                        <ProgressBar
                            ariaLabel={`${percentage}% course progress`}
                            className="course-path-progress"
                            value={percentage}
                        />

                        {chapters.length > 0 ? (
                            <div className="chapter-list">
                                {chapters.map((chapter, index) => (
                                    <ChapterAccordion chapter={chapter} defaultOpen key={chapter.id} index={index} />
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                description="This learning path is being prepared. Check back soon for published chapters and lessons."
                                icon="clock"
                                title="Learning path coming soon"
                            />
                        )}
                    </Card>
                </div>

                <aside className="detail-aside">
                    <Card className="course-status-card" padding="lg">
                        <p className="type-mono-label dashboard-card-label">Overview</p>
                        <h2 className="type-h2">Course status</h2>

                        <p className="course-status-copy">
                            {available
                                ? course.challenges_available
                                    ? 'Lessons and coding quests are ready to play. Follow the path in order to unlock each step.'
                                    : 'Lessons are ready to study. Coding quests will open after the execution service is verified.'
                                : 'Lessons and coding quests are being prepared for this course.'}
                        </p>

                        <dl className="course-facts">
                            <div>
                                <dt>Language</dt>
                                <dd>{titleCase(course.language)}</dd>
                            </div>
                            <div>
                                <dt>Difficulty</dt>
                                <dd>{titleCase(course.difficulty)}</dd>
                            </div>
                            <div>
                                <dt>Chapters</dt>
                                <dd>{course.chapters_count ?? chapters.length}</dd>
                            </div>
                            <div>
                                <dt>Lessons</dt>
                                <dd>{course.lessons_count ?? lessons.length}</dd>
                            </div>
                        </dl>

                        {hasProgress && (
                            <ProgressBar
                                className="course-aside-progress"
                                label="Course progress"
                                showValue
                                tone={percentage === 100 ? 'success' : 'primary'}
                                value={percentage}
                            />
                        )}

                        {nextLesson ? (
                            <ButtonLink className="course-status-cta" to={`/lessons/${nextLesson.id}`}>
                                {percentage > 0 ? 'Continue learning' : 'Start learning'} <Icon name="arrow" />
                            </ButtonLink>
                        ) : allCompleted && firstUnlockedLesson ? (
                            <ButtonLink className="course-status-cta" to={`/lessons/${firstUnlockedLesson.id}`} variant="secondary">
                                Review completed lessons <Icon name="arrow" />
                            </ButtonLink>
                        ) : (
                            <Button className="course-status-cta" disabled variant="secondary">
                                Lessons not available yet
                            </Button>
                        )}
                    </Card>

                    {nextLesson && (
                        <Card className="next-up-card" padding="md">
                            <p className="type-mono-label dashboard-card-label">Next up</p>
                            <h3 className="type-h3">{nextLesson.title}</h3>
                            {nextLesson.learning_objective && <p>{nextLesson.learning_objective}</p>}
                        </Card>
                    )}
                </aside>
            </div>
        </div>
    );
}
