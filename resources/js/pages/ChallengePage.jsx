import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

const CodeEditor = lazy(() => import('../components/CodeEditor.jsx'));
import Icon from '../components/Icon.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button, { ButtonLink } from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import StatusIndicator from '../components/ui/StatusIndicator.jsx';
import { apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const languageConfig = {
    python: { name: 'Python', runtime: 'Python 3', filename: 'solution.py' },
    javascript: { name: 'JavaScript', runtime: 'JavaScript (Node.js)', filename: 'solution.js' },
    'html-css': { name: 'HTML & CSS', runtime: 'HTML & CSS', filename: 'solution.html' },
};

const executionLabels = {
    running: 'Running tests',
    accepted: 'Accepted',
    wrong_answer: 'Wrong answer',
    runtime_error: 'Runtime error',
    time_limit: 'Execution timed out',
    compile_error: 'Compile error',
    runner_unavailable: 'Runner unavailable',
    runner_unverified: 'Runner unavailable',
    runner_timeout: 'Runner timed out',
    runner_connection_failure: 'Runner unavailable',
    runner_authentication_failure: 'Runner credentials need attention',
    runner_provider_error: 'Runner unavailable',
    runner_protocol_error: 'Runner returned an unexpected response',
    runner_poll_timeout: 'Runner timed out',
};

function languageDetails(language) {
    if (languageConfig[language]) {
        return languageConfig[language];
    }

    const name = language
        ? language.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
        : 'Code';

    return { name, runtime: name, filename: 'solution.txt' };
}

function isRunnerCode(code) {
    return typeof code === 'string' && code.startsWith('runner_');
}

function executionTone(status) {
    if (!status) {
        return 'neutral';
    }

    if (status === 'accepted') {
        return 'success';
    }

    if (status === 'running') {
        return 'info';
    }

    if (isRunnerCode(status)) {
        return 'warning';
    }

    return 'error';
}

function QuestGrid({ config, completed }) {
    const grid = config?.grid ?? { rows: 3, columns: 5, start: 10, goal: 4, path: [10, 9, 8, 3, 4] };
    const rows = Number(grid.rows) > 0 ? Number(grid.rows) : 3;
    const columns = Number(grid.columns) > 0 ? Number(grid.columns) : 5;
    const path = new Set(grid.path ?? []);

    return (
        <div
            aria-label={completed ? 'Quest route unlocked' : 'Quest route locked'}
            className={`quest-grid${completed ? ' quest-grid-complete' : ''}`}
            role="img"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
            {Array.from({ length: rows * columns }, (_, cell) => {
                const isStart = cell === grid.start;
                const isGoal = cell === grid.goal;
                const isRoute = path.has(cell);

                return (
                    <div
                        aria-hidden="true"
                        className={`quest-tile${isRoute ? ' quest-tile-route' : ''}${completed && isRoute ? ' quest-tile-open' : ''}${isStart ? ' quest-tile-start' : ''}${isGoal ? ' quest-tile-goal' : ''}`}
                        key={cell}
                    >
                        {isStart ? 'S' : isGoal ? (completed ? '✓' : '•') : isRoute && completed ? '↗' : ''}
                    </div>
                );
            })}
        </div>
    );
}

export default function ChallengePage() {
    const { challengeId } = useParams();
    const { updateUser } = useAuth();
    const [challenge, setChallenge] = useState(null);
    const [sourceCode, setSourceCode] = useState('');
    const [result, setResult] = useState(null);
    const [hintCount, setHintCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isRunning, setIsRunning] = useState(false);
    const [loadError, setLoadError] = useState(null);
    const [runError, setRunError] = useState(null);
    const [loadAttempt, setLoadAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        setChallenge(null);
        setLoadError(null);
        setResult(null);
        setRunError(null);
        setHintCount(0);
        setSourceCode('');

        apiRequest(`/api/challenges/${challengeId}`)
            .then((response) => {
                if (active) {
                    setChallenge(response.data);
                    setSourceCode(response.data.starter_code);
                }
            })
            .catch((error) => {
                if (active) {
                    setLoadError({ code: error.code, message: error.message, retryable: error.retryable });
                }
            })
            .finally(() => {
                if (active) {
                    setIsLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [challengeId, loadAttempt]);

    function applyProgress(response) {
        if (!response) {
            return;
        }

        setChallenge((current) => {
            if (!current) {
                return current;
            }

            const progress = { ...current.progress };

            if (typeof response.attempts === 'number') {
                progress.attempts = response.attempts;
            }

            if (typeof response.best_score === 'number') {
                progress.best_score = response.best_score;
            }

            if (response.challenge_completed) {
                progress.status = 'completed';
                progress.completed = true;
            }

            return { ...current, progress };
        });
    }

    async function runCode() {
        setRunError(null);
        setResult(null);
        setIsRunning(true);

        try {
            const response = await apiRequest(`/api/challenges/${challengeId}/run`, {
                method: 'POST',
                body: { source_code: sourceCode },
            });
            setResult(response);
            applyProgress(response);

            if (response.xp_earned > 0) {
                apiRequest('/api/user')
                    .then((userResponse) => updateUser(userResponse.user))
                    .catch(() => {});
            }
        } catch (error) {
            applyProgress(error.payload);
            setRunError({ code: error.code, message: error.message, retryable: error.retryable });
        } finally {
            setIsRunning(false);
        }
    }

    function resetCode() {
        if (challenge) {
            setSourceCode(challenge.starter_code);
        }
    }

    if (isLoading) {
        return (
            <div className="page-container page-container-wide">
                <LoadingState message="Loading coding quest…" />
            </div>
        );
    }

    if (loadError || !challenge) {
        const runnerUnavailable = isRunnerCode(loadError?.code);
        const locked = loadError?.code === 'challenge_locked';
        const missing = loadError?.code === 'not_found';
        const title = runnerUnavailable
            ? 'Runner unavailable'
            : locked
              ? 'Quest locked'
              : missing
                ? 'Quest not found'
                : 'Quest unavailable';

        return (
            <div className="page-container page-container-wide">
                <ErrorState
                    action={
                        <ButtonLink to="/courses" variant="secondary">
                            <Icon name="back" /> Back to courses
                        </ButtonLink>
                    }
                    icon={locked ? 'lock' : 'alert'}
                    message={loadError?.message || 'This quest is unavailable.'}
                    onRetry={loadError?.retryable ? () => setLoadAttempt((attempt) => attempt + 1) : null}
                    retryLabel="Retry connection"
                    title={title}
                    tone={runnerUnavailable ? 'warning' : 'error'}
                />
            </div>
        );
    }

    const completed = Boolean(challenge.progress?.completed);
    const language = languageDetails(challenge.language);
    const starterCode = challenge.starter_code ?? '';
    const hints = challenge.hints ?? [];
    const attempts = challenge.progress?.attempts ?? 0;
    const bestScore = challenge.progress?.best_score ?? 0;
    const runnerFailed = Boolean(runError && isRunnerCode(runError.code));
    const statusInfo = isRunning
        ? { label: executionLabels.running, tone: 'info', pulse: true }
        : runError
          ? {
                label: runnerFailed
                    ? executionLabels[runError.code] ?? 'Runner unavailable'
                    : 'Execution failed',
                tone: runnerFailed ? 'warning' : 'error',
            }
          : result
            ? {
                  label: executionLabels[result.execution_status] ?? 'Execution finished',
                  tone: executionTone(result.execution_status),
              }
            : completed
              ? { label: 'Completed', tone: 'success' }
              : { label: 'Not started', tone: 'neutral' };
    const consoleTone = isRunning
        ? 'info'
        : runError
          ? runnerFailed
              ? 'warning'
              : 'error'
          : result
            ? executionTone(result.execution_status)
            : 'neutral';

    const breadcrumbs = [
        { label: challenge.lesson.course_title, to: `/courses/${challenge.lesson.course_id}` },
        { label: challenge.lesson.title, to: `/lessons/${challenge.lesson.id}` },
        { label: 'Coding Quest' },
    ];

    return (
        <div className="page-container page-container-wide challenge-page">
            <PageHeader
                actions={
                    <div className="challenge-header-meta">
                        <Badge icon={<Icon name="bolt" />} variant="primary">
                            +{challenge.xp_reward} XP
                        </Badge>
                        <StatusIndicator pulse={statusInfo.pulse} tone={statusInfo.tone}>
                            {statusInfo.label}
                        </StatusIndicator>
                    </div>
                }
                breadcrumbs={breadcrumbs}
                description="Read the brief, build your solution in the editor, and run it against the test suite."
                eyebrow={`${challenge.lesson.course_title} · ${language.name} quest`}
                title={challenge.title}
            />

            <div className="challenge-workspace">
                <aside className="challenge-sidebar">
                    <Card className="challenge-brief-card" padding="lg">
                        <div className="section-heading-row">
                            <div>
                                <p className="type-mono-label dashboard-card-label">Challenge</p>
                                <h2 className="type-h3">Quest brief</h2>
                            </div>
                            <Badge variant="neutral">{language.name}</Badge>
                        </div>
                        <p className="challenge-instructions">{challenge.instructions}</p>
                        <div className="challenge-objective">
                            <span aria-hidden="true" className="challenge-objective-icon">
                                <Icon name="target" />
                            </span>
                            <div>
                                <p className="type-mono-label">Objective</p>
                                <p>
                                    {challenge.game_config?.objective ??
                                        'Solve the coding challenge to unlock the route.'}
                                </p>
                            </div>
                        </div>
                    </Card>

                    <Card className="quest-map-card" padding="lg">
                        <div className="section-heading-row">
                            <h2 className="type-h3">Quest map</h2>
                            <StatusIndicator tone={completed ? 'success' : 'neutral'}>
                                {completed ? 'Route unlocked' : 'Route locked'}
                            </StatusIndicator>
                        </div>
                        <QuestGrid completed={completed} config={challenge.game_config} />
                        <p className="quest-map-note">
                            {completed
                                ? 'The route is unlocked. Replay this quest any time to keep practicing.'
                                : 'The route unlocks when every test passes.'}
                        </p>
                    </Card>

                    <Card className="challenge-hints-card" padding="lg">
                        <div className="section-heading-row">
                            <h2 className="type-h3">Hints</h2>
                            <span className="hint-count">
                                {Math.min(hintCount, hints.length)}/{hints.length}
                            </span>
                        </div>

                        {hints.length === 0 ? (
                            <p className="hint-empty">No hints are provided for this quest.</p>
                        ) : (
                            <>
                                {hintCount === 0 && (
                                    <p className="hint-empty">
                                        Try solving it first, then reveal a hint if you get stuck.
                                    </p>
                                )}
                                {hintCount > 0 && (
                                    <ol className="hint-list">
                                        {hints.slice(0, hintCount).map((hint, index) => (
                                            <li key={index}>{hint}</li>
                                        ))}
                                    </ol>
                                )}
                                {hintCount < hints.length ? (
                                    <Button
                                        onClick={() => setHintCount((count) => count + 1)}
                                        size="sm"
                                        variant="secondary"
                                    >
                                        <Icon name="lightbulb" /> Reveal next hint
                                    </Button>
                                ) : (
                                    <p className="hint-end">All hints revealed.</p>
                                )}
                            </>
                        )}
                    </Card>
                </aside>

                <Card className="editor-panel" padding="none">
                    <div className="editor-toolbar">
                        <div className="editor-file">
                            <span aria-hidden="true" className="editor-file-dot" />
                            <span className="editor-filename">{language.filename}</span>
                        </div>
                        <div className="editor-toolbar-meta">
                            <Badge variant="neutral">{language.name}</Badge>
                            <span>{language.runtime}</span>
                        </div>
                    </div>

                    <Suspense
                        fallback={
                            <div className="editor-loading" role="status">
                                Loading code editor…
                            </div>
                        }
                    >
                        <CodeEditor language={challenge.language} onChange={setSourceCode} value={sourceCode} />
                    </Suspense>

                    <div className="editor-actions">
                        <span className="submission-count">
                            <Icon name="clock" /> Attempts: {attempts}
                            {attempts > 0 ? ` · Best score: ${bestScore}` : ''}
                        </span>
                        <div className="editor-button-group">
                            <Button
                                disabled={isRunning || sourceCode === starterCode}
                                onClick={resetCode}
                                size="sm"
                                variant="secondary"
                            >
                                <Icon name="refresh" /> Reset code
                            </Button>
                            <Button
                                disabled={isRunning}
                                isLoading={isRunning}
                                loadingLabel="Running tests…"
                                onClick={runCode}
                                size="sm"
                            >
                                <Icon name="play" /> Run code
                            </Button>
                        </div>
                    </div>

                    <div aria-live="polite" className={`run-console console-${consoleTone}`}>
                        <div className="console-heading">
                            <span className="console-title">
                                <Icon name="terminal" /> Console
                            </span>
                            <StatusIndicator pulse={statusInfo.pulse} tone={statusInfo.tone}>
                                {statusInfo.label}
                            </StatusIndicator>
                            {result && (
                                <span className="console-tests">
                                    {result.passed_tests}/{result.total_tests} tests passed
                                </span>
                            )}
                        </div>

                        <div className="console-body">
                            {isRunning && (
                                <p className="console-placeholder">
                                    <Spinner size="sm" /> Execution in progress. Your code is preserved while
                                    tests run.
                                </p>
                            )}
                            {!isRunning && !result && !runError && (
                                <p className="console-placeholder">
                                    {completed
                                        ? 'Quest already accepted. Replay it to check your solution again.'
                                        : 'Your output and test result will appear here.'}
                                </p>
                            )}
                            {result?.output && (
                                <pre aria-label="Execution output" className="console-output">
                                    {result.output}
                                </pre>
                            )}
                            {result?.error_message && <p className="console-error">{result.error_message}</p>}
                            {runError && (
                                <div className={`console-alert${runnerFailed ? ' is-runner' : ''}`}>
                                    {runnerFailed && (
                                        <p className="console-alert-title">
                                            <Icon name="alert" /> Runner issue — not a code error
                                        </p>
                                    )}
                                    <p className="console-error">{runError.message}</p>
                                    {runError.retryable && (
                                        <Button
                                            disabled={isRunning}
                                            onClick={runCode}
                                            size="sm"
                                            variant="secondary"
                                        >
                                            <Icon name="refresh" /> Retry execution
                                        </Button>
                                    )}
                                </div>
                            )}
                            {result?.execution_status === 'accepted' && (
                                <p className="console-success-message">
                                    <Icon name="check" />{' '}
                                    {result.challenge_completed
                                        ? result.xp_earned > 0
                                            ? `Quest complete. +${result.xp_earned} XP earned.`
                                            : 'Quest complete. Progress saved.'
                                        : 'All tests passed for this run.'}
                                </p>
                            )}
                        </div>
                    </div>
                </Card>
            </div>

            {completed && (
                <Card aria-live="polite" className="quest-complete-panel" padding="lg">
                    <div className="quest-complete-copy">
                        <p className="eyebrow">
                            <span className="eyebrow-dot" />
                            Quest completed
                        </p>
                        <h2 className="type-h2">
                            {result?.challenge_completed && result.xp_earned > 0
                                ? `Quest completed · +${result.xp_earned} XP`
                                : 'Quest completed'}
                        </h2>
                        {challenge.lesson.learning_objective && (
                            <p>
                                <strong>Concept used:</strong> {challenge.lesson.learning_objective}
                            </p>
                        )}
                        {typeof result?.course_progress === 'number' && (
                            <p>Course progress: {result.course_progress}%.</p>
                        )}
                    </div>
                    <div className="quest-complete-actions">
                        {result?.next_lesson && (
                            <ButtonLink to={`/lessons/${result.next_lesson.id}`}>
                                Next lesson: {result.next_lesson.title} <Icon name="arrow" />
                            </ButtonLink>
                        )}
                        <ButtonLink
                            to={`/lessons/${challenge.lesson.id}`}
                            variant={result?.next_lesson ? 'secondary' : 'primary'}
                        >
                            Back to lesson
                        </ButtonLink>
                        <ButtonLink to={`/courses/${challenge.lesson.course_id}`} variant="ghost">
                            Course overview
                        </ButtonLink>
                    </div>
                </Card>
            )}
        </div>
    );
}
