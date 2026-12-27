import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ChallengeCard from '../components/ChallengeCard.jsx';
import Icon from '../components/Icon.jsx';
import Badge from '../components/ui/Badge.jsx';
import Breadcrumbs from '../components/ui/Breadcrumbs.jsx';
import Button, { ButtonLink } from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LessonPage() {
    const { lessonId } = useParams();
    const { updateUser } = useAuth();
    const [lesson, setLesson] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [errorCode, setErrorCode] = useState(null);
    const [xpEarned, setXpEarned] = useState(null);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isMounted = true;
        setIsLoading(true);
        setLesson(null);
        setError('');
        setErrorCode(null);
        setXpEarned(null);

        apiRequest(`/api/lessons/${lessonId}`)
            .then((response) => {
                if (isMounted) {
                    setLesson(response.data);
                }
            })
            .catch((requestError) => {
                if (isMounted) {
                    setError(requestError.message);
                    setErrorCode(requestError.code);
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
    }, [lessonId, retry]);

    async function completeLesson() {
        setError('');
        setErrorCode(null);
        setIsSaving(true);

        try {
            const response = await apiRequest(`/api/lessons/${lessonId}/complete`, { method: 'POST' });
            setLesson(response.lesson);
            setXpEarned(response.xp_earned);

            if (response.xp_earned > 0) {
                apiRequest('/api/user')
                    .then((userResponse) => updateUser(userResponse.user))
                    .catch(() => {});
            }
        } catch (requestError) {
            setError(requestError.message);
            setErrorCode(requestError.code);
        } finally {
            setIsSaving(false);
        }
    }

    if (isLoading) {
        return (
            <div className="page-container page-container-reading">
                <Breadcrumbs items={[{ label: 'Explore Courses', to: '/courses' }, { label: 'Lesson' }]} />
                <LoadingState message="Loading lesson…" />
            </div>
        );
    }

    if (error && !lesson) {
        const locked = errorCode === 'lesson_locked';

        return (
            <div className="page-container page-container-reading">
                <Breadcrumbs items={[{ label: 'Explore Courses', to: '/courses' }, { label: 'Lesson' }]} />
                <ErrorState
                    action={
                        <ButtonLink to="/courses" variant="secondary">
                            <Icon name="back" /> Back to courses
                        </ButtonLink>
                    }
                    icon={locked ? 'lock' : 'alert'}
                    message={error}
                    onRetry={locked ? null : () => setRetry((value) => value + 1)}
                    title={locked ? 'Lesson locked' : 'Lesson unavailable'}
                />
            </div>
        );
    }

    const coursePath = lesson.course ? `/courses/${lesson.course.id}` : '/courses';
    const challenges = lesson.challenges ?? (lesson.challenge ? [lesson.challenge] : []);
    const hasChallenges = challenges.length > 0;
    const completedChallenges = challenges.filter((challenge) => challenge.completed).length;
    const allChallengesCompleted = hasChallenges && completedChallenges === challenges.length;
    const challengePercentage =
        challenges.length > 0 ? Math.round((completedChallenges / challenges.length) * 100) : 0;

    const breadcrumbs = [{ label: 'Explore Courses', to: '/courses' }];
    if (lesson.course) {
        breadcrumbs.push({ label: lesson.course.title, to: coursePath });
    }
    breadcrumbs.push({ label: `Lesson ${lesson.order_number}` });

    return (
        <div className="page-container page-container-reading lesson-page">
            <PageHeader
                actions={
                    lesson.completed ? (
                        <Badge icon={<Icon name="check" />} variant="success">
                            Completed
                        </Badge>
                    ) : (
                        <Badge variant="primary">In progress</Badge>
                    )
                }
                breadcrumbs={breadcrumbs}
                description={lesson.learning_objective}
                eyebrow={`Lesson ${lesson.order_number}`}
                title={lesson.title}
            />

            {lesson.completed && (
                <div aria-live="polite" className="inline-alert inline-alert-success" role="status">
                    <Icon name="check" />
                    <span>
                        Lesson completed. Your course progress has been saved.
                        {xpEarned > 0 ? ` +${xpEarned} XP earned.` : ''}
                    </span>
                </div>
            )}

            {error && (
                <div aria-live="polite" className="inline-alert inline-alert-error" role="alert">
                    <Icon name="alert" />
                    <span>{error}</span>
                </div>
            )}

            <Card className="lesson-article" padding="lg">
                <section aria-labelledby="lesson-idea-heading">
                    <p className="type-mono-label lesson-section-label">The concept</p>
                    <h2 className="type-h2" id="lesson-idea-heading">
                        Understand the idea
                    </h2>
                    <p className="lesson-content">{lesson.content}</p>
                </section>

                {lesson.example_code && (
                    <section aria-labelledby="lesson-example-heading" className="lesson-example-section">
                        <p className="type-mono-label lesson-section-label">Example</p>
                        <h2 className="type-h2" id="lesson-example-heading">
                            See it in code
                        </h2>
                        <div className="lesson-code-block">
                            <div className="lesson-code-header">
                                <span className="type-mono-label">Code example</span>
                            </div>
                            <pre className="lesson-code">
                                <code>{lesson.example_code}</code>
                            </pre>
                        </div>
                        {lesson.expected_output && (
                            <div className="lesson-expected-output">
                                <span className="type-mono-label">Expected output</span>
                                <pre>
                                    <code>{lesson.expected_output}</code>
                                </pre>
                            </div>
                        )}
                    </section>
                )}
            </Card>

            {hasChallenges ? (
                <Card className="lesson-quests-panel" padding="lg">
                    <div className="section-heading-row">
                        <div>
                            <p className="type-mono-label lesson-section-label">Practice</p>
                            <h2 className="type-h2">
                                {challenges.length === 1 ? 'Coding quest' : 'Coding quests'}
                            </h2>
                        </div>
                        <Badge variant={allChallengesCompleted ? 'success' : 'primary'}>
                            {completedChallenges}/{challenges.length} completed
                        </Badge>
                    </div>

                    <p className="lesson-quests-intro">
                        {challenges.length === 1
                            ? 'Solve the coding quest to complete this lesson. Your lesson stays in progress until the backend accepts your solution.'
                            : `This lesson has ${challenges.length} coding quests. Complete every quest to finish the lesson.`}
                    </p>

                    {challenges.length > 1 && (
                        <ProgressBar
                            label="Coding quest progress"
                            showValue
                            tone={allChallengesCompleted ? 'success' : 'primary'}
                            value={challengePercentage}
                            valueLabel={`${completedChallenges}/${challenges.length} quests`}
                        />
                    )}

                    <div className="lesson-quest-list">
                        {challenges.map((challenge, index) => (
                            <ChallengeCard
                                challenge={challenge}
                                index={index}
                                key={challenge.id}
                                total={challenges.length}
                            />
                        ))}
                    </div>
                </Card>
            ) : (
                <Card className="lesson-quests-panel" padding="lg">
                    <div className="section-heading-row">
                        <div>
                            <p className="type-mono-label lesson-section-label">Wrap up</p>
                            <h2 className="type-h2">Finish this lesson</h2>
                        </div>
                    </div>
                    <p className="lesson-quests-intro">
                        {lesson.completed
                            ? 'This lesson is complete. You can review the concept and example any time.'
                            : 'Mark this lesson complete when you are ready. Your progress will be saved to your account.'}
                    </p>
                    <div className="lesson-complete-actions">
                        <Button
                            disabled={lesson.completed || isSaving}
                            isLoading={isSaving}
                            loadingLabel="Saving progress…"
                            onClick={completeLesson}
                            variant={lesson.completed ? 'secondary' : 'primary'}
                        >
                            {lesson.completed ? (
                                <>
                                    <Icon name="check" /> Lesson completed
                                </>
                            ) : (
                                <>
                                    Mark lesson complete <Icon name="check" />
                                </>
                            )}
                        </Button>
                    </div>
                </Card>
            )}

            <nav aria-label="Lesson navigation" className="lesson-footer-nav card">
                <div className="lesson-footer-links">
                    {lesson.previous_lesson_id && (
                        <ButtonLink size="sm" to={`/lessons/${lesson.previous_lesson_id}`} variant="secondary">
                            <Icon name="back" /> Previous lesson
                        </ButtonLink>
                    )}
                    <ButtonLink size="sm" to={coursePath} variant="ghost">
                        Course overview
                    </ButtonLink>
                </div>

                {lesson.next_lesson_id && lesson.next_lesson_unlocked ? (
                    <ButtonLink size="sm" to={`/lessons/${lesson.next_lesson_id}`} variant="secondary">
                        Next lesson <Icon name="arrow" />
                    </ButtonLink>
                ) : lesson.next_lesson_id ? (
                    <span className="lesson-next-locked">
                        <Icon name="lock" /> Next lesson unlocks when this lesson is complete
                    </span>
                ) : null}
            </nav>
        </div>
    );
}
