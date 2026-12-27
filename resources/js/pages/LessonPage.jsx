import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { apiRequest } from '../api.js';

export default function LessonPage() {
    const { lessonId } = useParams();
    const [lesson, setLesson] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [xpEarned, setXpEarned] = useState(null);

    useEffect(() => {
        let isMounted = true;

        apiRequest(`/api/lessons/${lessonId}`)
            .then((response) => {
                if (isMounted) {
                    setLesson(response.data);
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
    }, [lessonId]);

    async function completeLesson() {
        setError('');
        setIsSaving(true);

        try {
            const response = await apiRequest(`/api/lessons/${lessonId}/complete`, { method: 'POST' });
            setLesson(response.lesson);
            setXpEarned(response.xp_earned);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsSaving(false);
        }
    }

    if (isLoading) {
        return <main className="page-wrap"><div aria-live="polite" className="panel loading-state">Loading lesson…</div></main>;
    }

    if (error && !lesson) {
        return (
            <main className="page-wrap">
                <div aria-live="polite" className="panel error-state">
                    <p>{error}</p>
                    <Link className="button-secondary" to="/courses">Back to courses</Link>
                </div>
            </main>
        );
    }

    const coursePath = lesson.course ? `/courses/${lesson.course.id}` : '/courses';
    const challenges = lesson.challenges ?? (lesson.challenge ? [lesson.challenge] : []);
    const completedChallenges = challenges.filter((challenge) => challenge.completed).length;

    return (
        <main className="page-wrap lesson-page">
            <Link className="detail-back" to={coursePath}><Icon name="back" /> Back to course</Link>
            <span className="eyebrow"><span className="eyebrow-dot" /> Lesson {lesson.order_number}</span>
            <h1 className="page-title">{lesson.title}</h1>
            <p className="page-subtitle lesson-objective">{lesson.learning_objective}</p>
            {challenges.length > 1 && (
                <p className="lesson-quest-summary">
                    Coding quests: {completedChallenges}/{challenges.length} completed. Complete every quest to finish this lesson.
                </p>
            )}

            {lesson.completed && <div aria-live="polite" className="success-banner"><Icon name="check" /> Lesson completed. Your course progress has been saved.{xpEarned > 0 ? ` +${xpEarned} XP earned.` : ''}</div>}
            {error && <div aria-live="polite" className="inline-error">{error}</div>}

            <section className="panel lesson-content-panel">
                <h2 className="panel-heading">The idea</h2>
                <p className="lesson-copy">{lesson.content}</p>
                {lesson.example_code && (
                    <>
                        <h2 className="panel-heading lesson-example-heading">Example</h2>
                        <pre className="lesson-code"><code>{lesson.example_code}</code></pre>
                        {lesson.expected_output && <div className="lesson-output"><span>Expected output</span><code>{lesson.expected_output}</code></div>}
                    </>
                )}
            </section>

            <div className="lesson-footer-actions">
                <div className="lesson-navigation">
                    {lesson.previous_lesson_id && <Link className="button-secondary" to={`/lessons/${lesson.previous_lesson_id}`}><Icon name="back" /> Previous lesson</Link>}
                    <Link className="button-secondary" to={coursePath}>Course overview</Link>
                    {lesson.next_lesson_id && lesson.next_lesson_unlocked && <Link className="button-secondary" to={`/lessons/${lesson.next_lesson_id}`}>Next lesson <Icon name="arrow" /></Link>}
                </div>
                <div className="lesson-action-group">
                    {challenges.length === 1 ? (
                        <Link className={challenges[0].completed ? 'button-secondary' : 'button-primary'} to={`/challenges/${challenges[0].id}`}>
                            {challenges[0].completed ? 'Replay quest' : 'Start quest'} <Icon name="arrow" />
                        </Link>
                    ) : challenges.length > 1 ? (
                        <div className="lesson-quest-links">
                            {challenges.map((challenge) => (
                                <Link className={challenge.completed ? 'button-secondary' : 'button-primary'} key={challenge.id} to={`/challenges/${challenge.id}`}>
                                    {challenge.completed ? 'Replay quest' : 'Start quest'}: {challenge.title} <Icon name="arrow" />
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <button className="button-secondary" disabled={lesson.completed || isSaving} onClick={completeLesson} type="button">
                            {lesson.completed ? 'Lesson completed' : isSaving ? 'Saving progress…' : 'Mark lesson complete'}
                            {!lesson.completed && !isSaving && <Icon name="check" />}
                        </button>
                    )}
                </div>
            </div>
        </main>
    );
}
