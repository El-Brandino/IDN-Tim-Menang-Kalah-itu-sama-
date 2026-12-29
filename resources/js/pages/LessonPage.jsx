import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ChallengeCard from '../components/ChallengeCard.jsx';
import Icon from '../components/Icon.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button, { ButtonLink } from '../components/ui/Button.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { executionStatusLabel, isRunnerErrorCode } from '../constants/execution.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const CodeEditor = lazy(() => import('../components/CodeEditor.jsx'));

const CONSOLE_TAGS = {
    info: '[INFO]',
    wait: '[WAIT]',
    out: '[OUT]',
    ok: '[OK]',
    fail: '[FAIL]',
    warn: '[WARN]',
    error: '[ERROR]',
};

function consoleTag(kind) {
    return CONSOLE_TAGS[kind] ?? '[INFO]';
}

function levelLabel(orderNumber) {
    return `Level ${String(orderNumber ?? 1).padStart(2, '0')}`;
}

function firstLines(text, maxLines = 6) {
    return String(text).split('\n').slice(0, maxLines).join('\n');
}

export default function LessonPage() {
    const { lessonId } = useParams();
    const { updateUser } = useAuth();
    const [lesson, setLesson] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [errorCode, setErrorCode] = useState(null);
    const [retry, setRetry] = useState(0);
    const [sourceCode, setSourceCode] = useState('');
    const [isRunning, setIsRunning] = useState(false);
    const [result, setResult] = useState(null);
    const [lines, setLines] = useState([]);
    const [xpEarned, setXpEarned] = useState(null);
    const [materialOpen, setMaterialOpen] = useState(false);

    useDocumentTitle(lesson?.title ?? 'Lesson');

    useEffect(() => {
        let isMounted = true;
        setIsLoading(true);
        setLesson(null);
        setError('');
        setErrorCode(null);
        setResult(null);
        setXpEarned(null);
        setMaterialOpen(false);
        setLines([]);

        apiRequest(`/api/lessons/${lessonId}`)
            .then((response) => {
                if (!isMounted) {
                    return;
                }

                const data = response.data;
                setLesson(data);
                setSourceCode(data.example_code ?? '');
                setLines([
                    { kind: 'info', text: `${levelLabel(data.order_number)} loaded.` },
                    { kind: 'wait', text: 'Run your code to see what happened.' },
                ]);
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

    async function runCode() {
        if (isRunning || !lesson) {
            return;
        }

        setIsRunning(true);
        setLines((previous) => [...previous, { kind: 'wait', text: 'Running your code in the sandbox…' }]);

        try {
            const response = await apiRequest(`/api/lessons/${lessonId}/run`, {
                method: 'POST',
                body: { source_code: sourceCode },
            });

            const next = [];

            if (response.stdout) {
                next.push({ kind: 'out', text: response.stdout });
            }

            if (response.stderr) {
                next.push({ kind: 'error', text: firstLines(response.stderr) });
            }

            if (response.success) {
                next.push({
                    kind: 'ok',
                    text: response.lesson_completed
                        ? `Goal reached. Lesson completed.${response.xp_earned > 0 ? ` +${response.xp_earned} XP earned.` : ''}`
                        : 'Goal reached. Finish the coding quest to complete this lesson.',
                });
            } else {
                next.push({ kind: 'fail', text: response.reason ?? 'The goal was not reached.' });
            }

            setLines((previous) => [...previous, ...next]);
            setResult(response);

            if (response.success && response.lesson_completed) {
                setLesson((previous) =>
                    previous
                        ? {
                              ...previous,
                              completed: true,
                              next_lesson_id: response.next_lesson_id ?? null,
                              next_lesson_unlocked: Boolean(response.next_lesson_unlocked),
                          }
                        : previous,
                );
                setXpEarned(response.xp_earned);

                if (response.xp_earned > 0) {
                    apiRequest('/api/user')
                        .then((userResponse) => updateUser(userResponse.user))
                        .catch(() => {});
                }
            }
        } catch (requestError) {
            const runnerFailure = isRunnerErrorCode(requestError?.code);

            setLines((previous) => [
                ...previous,
                {
                    kind: runnerFailure ? 'warn' : 'error',
                    text: runnerFailure
                        ? `Runner issue, not a code error. ${requestError.message}`
                        : requestError.message,
                },
            ]);
            setResult({
                success: false,
                execution_status: requestError?.code ?? 'error',
                runner_error: runnerFailure,
            });
        } finally {
            setIsRunning(false);
        }
    }

    if (isLoading) {
        return (
            <div className="page-container">
                <LoadingState message="Loading lesson…" />
            </div>
        );
    }

    if (error && !lesson) {
        const locked = errorCode === 'lesson_locked';

        return (
            <div className="page-container">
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
    const worldTitle = lesson.chapter?.title ?? lesson.course?.title ?? 'Lesson';
    const isGrid = lesson.sandbox_mode === 'grid';
    const challenges = lesson.challenges ?? (lesson.challenge ? [lesson.challenge] : []);
    const completedChallenges = challenges.filter((challenge) => challenge.completed).length;
    const challengePercentage =
        challenges.length > 0 ? Math.round((completedChallenges / challenges.length) * 100) : 0;
    const statusLabel = result
        ? result.success
            ? 'Goal reached'
            : executionStatusLabel(
                  result.execution_status,
                  result.runner_error ? 'Runner unavailable' : 'Not accepted',
              )
        : 'Not run yet';

    return (
        <div className="page-container lesson-workspace-page">
            <div className="lesson-workspace">
                <aside className="lesson-panel card">
                    <header className="lesson-panel-head">
                        <span className="lesson-panel-world">{worldTitle}</span>
                        <span className="lesson-panel-number">
                            LESSON {String(lesson.order_number).padStart(2, '0')}
                        </span>
                    </header>

                    <p className="type-mono-label lesson-panel-crumb">
                        {lesson.course?.title ?? 'Course'} / {worldTitle}
                    </p>
                    <h1 className="lesson-panel-title">{lesson.title}</h1>

                    {lesson.content && (
                        <div className={`lesson-material${materialOpen ? ' is-open' : ''}`}>
                            <p>{lesson.content}</p>
                            <button
                                className="lesson-material-toggle"
                                onClick={() => setMaterialOpen((open) => !open)}
                                type="button"
                            >
                                {materialOpen ? 'Show less' : 'Read more'}
                            </button>
                        </div>
                    )}

                    {lesson.example_code && (
                        <section className="lesson-block">
                            <p className="type-mono-label">Your first command</p>
                            <pre className="lesson-block-code">
                                <code>{lesson.example_code}</code>
                            </pre>
                        </section>
                    )}

                    <section className="lesson-block">
                        <p className="type-mono-label">What to do</p>
                        <p className="lesson-block-text">{lesson.learning_objective}</p>
                    </section>

                    <section className="lesson-hint">
                        <p className="type-mono-label">Hint</p>
                        {isGrid ? (
                            <p className="lesson-block-text">
                                Guide the robot to the flag without bumping into a wall.
                            </p>
                        ) : lesson.expected_output ? (
                            <>
                                <p className="lesson-block-text">Your program must print:</p>
                                <pre className="lesson-block-code">
                                    <code>{lesson.expected_output}</code>
                                </pre>
                            </>
                        ) : (
                            <p className="lesson-block-text">Run the example, then adjust it until it works.</p>
                        )}
                    </section>

                    <nav aria-label="Lesson navigation" className="lesson-panel-nav">
                        {lesson.previous_lesson_id ? (
                            <ButtonLink size="sm" to={`/lessons/${lesson.previous_lesson_id}`} variant="ghost">
                                <Icon name="back" /> Previous
                            </ButtonLink>
                        ) : (
                            <span />
                        )}
                        <ButtonLink size="sm" to={coursePath} variant="ghost">
                            Course
                        </ButtonLink>
                        {lesson.next_lesson_id && lesson.next_lesson_unlocked ? (
                            <ButtonLink size="sm" to={`/lessons/${lesson.next_lesson_id}`} variant="ghost">
                                Next <Icon name="arrow" />
                            </ButtonLink>
                        ) : (
                            <span className="lesson-next-locked">
                                <Icon name="lock" /> Locked
                            </span>
                        )}
                    </nav>
                </aside>

                <section aria-label="Gameplay" className="lesson-stage">
                    {isGrid ? (
                        <div className="lesson-stage-placeholder">
                            <Icon name="code" />
                            <p>Gameplay view arrives with the world art. Your code still runs and the goal is checked.</p>
                        </div>
                    ) : result?.stdout ? (
                        <pre className="lesson-stage-output">
                            <code>{result.stdout}</code>
                        </pre>
                    ) : (
                        <div className="lesson-stage-placeholder">
                            <Icon name="code" />
                            <p>Run your code to see the output here.</p>
                        </div>
                    )}
                </section>

                <section aria-label="Code editor" className="lesson-editor card">
                    <header className="lesson-pane-head">
                        <span className="type-mono-label">controller.py</span>
                        <Button
                            disabled={isRunning}
                            isLoading={isRunning}
                            loadingLabel="Running…"
                            onClick={runCode}
                            size="sm"
                        >
                            Run code
                        </Button>
                    </header>

                    <div className="lesson-editor-body">
                        <Suspense fallback={<div className="lesson-editor-fallback">Loading editor…</div>}>
                            <CodeEditor language={lesson.course?.language ?? 'python'} onChange={setSourceCode} value={sourceCode} />
                        </Suspense>
                    </div>
                </section>

                <section aria-label="Console" className="lesson-console card">
                    <header className="lesson-pane-head">
                        <span className="lesson-pane-title">Console</span>
                        <span className="type-mono-label">Output</span>
                    </header>

                    <ol aria-live="polite" className="lesson-console-lines">
                        {lines.map((line, index) => (
                            <li className={`console-line console-line-${line.kind}`} key={`${line.kind}-${index}`}>
                                <span className="console-tag">{consoleTag(line.kind)}</span>
                                <span className="console-text">{line.text}</span>
                            </li>
                        ))}
                    </ol>

                    <footer
                        className={`lesson-console-status${result ? (result.success ? ' is-success' : ' is-failed') : ''}`}
                    >
                        {statusLabel}
                    </footer>
                </section>
            </div>

            {xpEarned > 0 && (
                <div aria-live="polite" className="inline-alert inline-alert-success" role="status">
                    <Icon name="check" />
                    <span>Lesson completed. +{xpEarned} XP earned.</span>
                </div>
            )}

            {lesson.completed && xpEarned === null && (
                <div className="lesson-completed-flag">
                    <Badge icon={<Icon name="check" />} variant="success">
                        Completed
                    </Badge>
                </div>
            )}

            {challenges.length > 0 && (
                <section aria-label="Coding quests" className="lesson-quests-panel card">
                    <div className="section-heading-row">
                        <div>
                            <p className="type-mono-label lesson-section-label">Practice</p>
                            <h2 className="type-h2">
                                {challenges.length === 1 ? 'Coding quest' : 'Coding quests'}
                            </h2>
                        </div>
                        <Badge variant={completedChallenges === challenges.length ? 'success' : 'primary'}>
                            {completedChallenges}/{challenges.length} completed
                        </Badge>
                    </div>

                    {challenges.length > 1 && (
                        <ProgressBar
                            label="Coding quest progress"
                            showValue
                            tone={completedChallenges === challenges.length ? 'success' : 'primary'}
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
                </section>
            )}
        </div>
    );
}
