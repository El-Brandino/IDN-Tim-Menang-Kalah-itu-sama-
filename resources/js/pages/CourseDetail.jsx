import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { apiRequest } from '../api.js';

function challengeStatus(lesson) {
    const challenges = lesson.challenges ?? (lesson.challenge ? [lesson.challenge] : []);

    if (challenges.length === 0) {
        return null;
    }

    const completed = challenges.filter((challenge) => challenge.completed).length;

    if (challenges.length === 1) {
        return completed === 1 ? 'Challenge completed' : 'Challenge available';
    }

    return completed === challenges.length
        ? `All ${challenges.length} challenges completed`
        : `${completed}/${challenges.length} challenges completed`;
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

        Promise.all([
            apiRequest(`/api/courses/${courseId}`),
            apiRequest(`/api/courses/${courseId}/chapters`),
        ])
            .then(([courseResponse, chapterResponse]) => {
                if (isMounted) {
                    setCourse(courseResponse.data);
                    setChapters(chapterResponse.data ?? []);
                    setError('');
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

    if (isLoading) {
        return <main className="page-wrap"><div aria-live="polite" className="panel loading-state">Loading course details…</div></main>;
    }

    if (error || !course) {
        return (
            <main className="page-wrap">
                <Link className="detail-back" to="/courses"><Icon name="back" /> All courses</Link>
                <div aria-live="polite" className="panel error-state">
                    <p>{error || 'This course could not be found.'}</p>
                    <button className="button-secondary" onClick={() => { setIsLoading(true); setRetry((value) => value + 1); }} type="button">Try again</button>
                </div>
            </main>
        );
    }

    const nextLesson = lessons.find((lesson) => !lesson.locked && !lesson.completed) ?? null;
    const firstUnlockedLesson = lessons.find((lesson) => !lesson.locked) ?? null;
    const allCompleted = lessons.length > 0 && lessons.every((lesson) => lesson.completed);
    const objectives = [...new Set(lessons.map((lesson) => lesson.learning_objective).filter(Boolean))];
    const percentage = course.progress_percentage ?? 0;

    return (
        <main className="page-wrap">
            <Link className="detail-back" to="/courses"><Icon name="back" /> All courses</Link>
            <div className="detail-heading">
                <span aria-hidden="true" className="language-mark">{course.mark}</span>
                <div>
                    <span className="eyebrow"><span className="eyebrow-dot" /> {course.language} · {course.difficulty}</span>
                    <h1 className="page-title">{course.title}</h1>
                </div>
            </div>
            <p className="page-subtitle" style={{ marginTop: 15 }}>{course.description}</p>
            {objectives.length > 0 && <section className="panel detail-panel objectives-panel"><h2 className="panel-heading">What you’ll learn</h2><ul className="objective-list">{objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul></section>}

            <div className="detail-layout">
                <section aria-labelledby="path-heading" className="panel detail-panel">
                    <div className="panel-heading-row">
                        <h2 className="panel-heading" id="path-heading">Learning path</h2>
                        <span className="panel-kicker">{course.lessons_count} lessons · {percentage}% complete</span>
                    </div>
                    <div className="progress-track course-progress-track" role="progressbar" aria-label={`${percentage}% course progress`} aria-valuenow={percentage} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${percentage}%` }} /></div>
                    {chapters.length > 0 ? chapters.map((chapter) => (
                        <div className="chapter-section" key={chapter.id}>
                            <div className="chapter-title-row"><span className="chapter-index">{String(chapter.order_number).padStart(2, '0')}</span><h3>{chapter.title}</h3><span className="panel-kicker">{chapter.lessons_completed}/{chapter.lessons_total} · {chapter.status.replace('_', ' ')}</span></div>
                            {chapter.description && <p className="chapter-description">{chapter.description}</p>}
                            <div className="concept-list">
                                {chapter.lessons.map((lesson) => {
                                    const status = challengeStatus(lesson);

                                    return (
                                        <div aria-disabled={lesson.locked} className={`concept-row lesson-row${lesson.locked ? ' lesson-locked' : ''}`} key={lesson.id}>
                                            <span className="concept-number">{String(lesson.order_number).padStart(2, '0')}</span>
                                            <div className="lesson-row-copy"><div className="concept-name">{lesson.title}</div><div className="concept-note">{lesson.locked ? 'Complete the previous lesson to unlock this one.' : lesson.learning_objective}</div>{status && <span className="lesson-challenge-status">{status}</span>}</div>
                                            {lesson.locked ? <span className="panel-kicker">Locked</span> : lesson.completed ? <span aria-label="Completed" className="lesson-completed"><Icon name="check" /></span> : <Link aria-label={`Open ${lesson.title}`} className="lesson-open-icon" to={`/lessons/${lesson.id}`}><Icon name="arrow" /></Link>}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )) : (
                        <div className="activity-empty"><Icon name="clock" /> The learning path is being prepared.</div>
                    )}
                </section>

                <aside className="panel detail-panel detail-aside">
                    <div className="panel-heading-row">
                        <h2 className="panel-heading">Course status</h2>
                        <span className="course-status">{course.status === 'available' ? 'Available' : 'Coming soon'}</span>
                    </div>
                    <p>{course.status === 'available'
                        ? course.challenges_available
                            ? 'Lessons and coding quests are ready to play.'
                            : 'Lessons are ready to study. Coding quests will open after the execution service is verified.'
                        : 'Lessons and coding quests are being prepared for this course.'}</p>
                    {nextLesson ? (
                        <Link className="button-secondary" to={`/lessons/${nextLesson.id}`}>{percentage > 0 ? 'Continue learning' : 'Start learning'} <Icon name="arrow" /></Link>
                    ) : allCompleted && firstUnlockedLesson ? (
                        <Link className="button-secondary" to={`/lessons/${firstUnlockedLesson.id}`}>Review completed lessons <Icon name="arrow" /></Link>
                    ) : (
                        <button aria-disabled="true" className="button-secondary" disabled type="button">Lessons not available yet</button>
                    )}
                </aside>
            </div>
        </main>
    );
}
