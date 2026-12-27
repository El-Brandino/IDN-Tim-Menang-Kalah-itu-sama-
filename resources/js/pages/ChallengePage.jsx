import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import CodeEditor from '../components/CodeEditor.jsx';
import Icon from '../components/Icon.jsx';
import { apiRequest } from '../api.js';

const languageConfig = {
    python: { name: 'Python', runtime: 'Python 3', filename: 'solution.py' },
    javascript: { name: 'JavaScript', runtime: 'JavaScript (Node.js)', filename: 'solution.js' },
    'html-css': { name: 'HTML & CSS', runtime: 'HTML & CSS', filename: 'solution.html' },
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

function QuestGrid({ config, completed }) {
    const grid = config?.grid ?? { rows: 3, columns: 5, start: 10, goal: 4, path: [10, 9, 8, 3, 4] };
    const path = new Set(grid.path ?? []);

    return (
        <div aria-label={completed ? 'Quest route unlocked' : 'Quest route locked'} className={`quest-grid${completed ? ' quest-grid-complete' : ''}`}>
            {Array.from({ length: grid.rows * grid.columns }, (_, cell) => {
                const isStart = cell === grid.start;
                const isGoal = cell === grid.goal;
                const isRoute = path.has(cell);

                return (
                    <div className={`quest-tile${isRoute ? ' quest-tile-route' : ''}${completed && isRoute ? ' quest-tile-open' : ''}${isStart ? ' quest-tile-start' : ''}${isGoal ? ' quest-tile-goal' : ''}`} key={cell}>
                        {isStart ? 'S' : isGoal ? (completed ? '✓' : '•') : isRoute && completed ? '↗' : ''}
                    </div>
                );
            })}
        </div>
    );
}

export default function ChallengePage() {
    const { challengeId } = useParams();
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
        setLoadError(null);
        setResult(null);
        setRunError(null);
        setHintCount(0);
        apiRequest(`/api/challenges/${challengeId}`)
            .then((response) => {
                if (active) {
                    setChallenge(response.data);
                    setSourceCode(response.data.starter_code);
                }
            })
            .catch((error) => {
                if (active) setLoadError({ code: error.code, message: error.message, retryable: error.retryable });
            })
            .finally(() => {
                if (active) setIsLoading(false);
            });

        return () => { active = false; };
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

    if (isLoading) return <main className="page-wrap"><div aria-live="polite" className="panel loading-state">Loading quest…</div></main>;
    if (loadError || !challenge) {
        const isRunnerUnavailable = loadError?.code?.startsWith('runner_') ?? false;

        return (
            <main className="page-wrap">
                <div aria-live="polite" className={`panel error-state${isRunnerUnavailable ? ' runner-error-state' : ''}`}>
                    {isRunnerUnavailable && <strong>Runner unavailable</strong>}
                    <p>{loadError?.message || 'This quest is unavailable.'}</p>
                    <div className="challenge-error-actions">
                        {loadError?.retryable && <button className="button-secondary" onClick={() => setLoadAttempt((attempt) => attempt + 1)} type="button">Retry connection</button>}
                        <Link className="button-secondary" to="/courses">Back to courses</Link>
                    </div>
                </div>
            </main>
        );
    }

    const completed = Boolean(challenge.progress?.completed);
    const language = languageDetails(challenge.language);
    const starterCode = challenge.starter_code ?? '';
    const hints = challenge.hints ?? [];
    const executionStatus = isRunning ? 'running' : result?.execution_status ?? runError?.code ?? null;
    const executionLabels = {
        running: 'Execution in progress',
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
    const unavailable = runError && (runError.code?.startsWith('runner_') ?? false);

    return (
        <main className="page-wrap challenge-page">
            <Link className="detail-back" to={`/lessons/${challenge.lesson.id}`}><Icon name="back" /> Back to lesson</Link>
            <div className="challenge-heading">
                <div>
                    <span className="eyebrow"><span className="eyebrow-dot" /> {challenge.lesson.course_title} · {language.name} quest</span>
                    <h1 className="page-title">{challenge.title}</h1>
                    <p className="page-subtitle">{challenge.instructions}</p>
                </div>
                <div className="challenge-xp"><span>Reward</span><strong>+{challenge.xp_reward} XP</strong></div>
            </div>

            <div className="challenge-workspace">
                <section className="panel quest-panel">
                    <div className="challenge-section-heading"><span className="eyebrow-dot" /><h2>Quest map</h2></div>
                    <p className="quest-objective">{challenge.game_config?.objective ?? 'Solve the coding challenge to unlock the route.'}</p>
                    <QuestGrid completed={completed} config={challenge.game_config} />
                    <div className="quest-state" aria-live="polite">
                        <span className={`quest-state-indicator${completed ? ' is-unlocked' : ''}`} />
                        {completed ? 'Route unlocked' : 'Route locked until all tests pass'}
                    </div>
                    <div className="challenge-hints">
                        <div className="challenge-section-heading"><h2>Hints</h2><span>{Math.min(hintCount, hints.length)}/{hints.length}</span></div>
                        {hintCount > 0 && <ol>{hints.slice(0, hintCount).map((hint, index) => <li key={index}>{hint}</li>)}</ol>}
                        {hintCount < hints.length && <button className="button-secondary hint-button" onClick={() => setHintCount((count) => count + 1)} type="button">Reveal next hint</button>}
                    </div>
                </section>

                <section className="panel editor-panel">
                    <div className="editor-toolbar"><div><span className="editor-file-dot" /> {language.filename}</div><span>{language.runtime}</span></div>
                    <CodeEditor language={challenge.language} onChange={setSourceCode} value={sourceCode} />
                    <div className="editor-actions">
                        <span className="submission-count">Attempts: {challenge.progress?.attempts ?? 0}</span>
                        <div className="editor-button-group">
                            <button className="button-secondary editor-reset-button" disabled={isRunning || sourceCode === starterCode} onClick={resetCode} type="button">Reset code</button>
                            <button className="button-primary run-button" disabled={isRunning} onClick={runCode} type="button">{isRunning ? 'Running tests…' : 'Run code'} <Icon name="arrow" /></button>
                        </div>
                    </div>
                    <div aria-live="polite" className={`run-console${result?.execution_status === 'accepted' ? ' console-success' : ''}${unavailable ? ' console-unavailable' : ''}`}>
                        <div className="console-heading">
                            <span>Console</span>
                            {executionStatus && <span className="execution-status">{executionLabels[executionStatus] ?? 'Execution failed'}</span>}
                            {result && <span>{result.passed_tests}/{result.total_tests} tests passed</span>}
                        </div>
                        {isRunning && <p className="console-placeholder">Execution in progress. Your code is preserved while tests run.</p>}
                        {!isRunning && !result && !runError && <p className="console-placeholder">Your output and test result will appear here.</p>}
                        {result?.output && <pre>{result.output}</pre>}
                        {result?.error_message && <p className="console-error">{result.error_message}</p>}
                        {runError && <>
                            <p className="console-error">{runError.message}</p>
                            {runError.retryable && <button className="button-secondary retry-button" disabled={isRunning} onClick={runCode} type="button">Retry execution</button>}
                        </>}
                        {result?.challenge_completed && result?.execution_status === 'accepted' && <p className="console-success-message">Quest complete. {result.xp_earned > 0 ? `+${result.xp_earned} XP earned.` : 'Progress saved.'}</p>}
                    </div>
                </section>
            </div>

            {completed && (
                <section aria-live="polite" className="panel quest-complete-panel">
                    <div className="quest-complete-copy">
                        <span className="eyebrow"><span className="eyebrow-dot" /> Quest completed</span>
                        <h2>{result?.challenge_completed && result.xp_earned > 0 ? `Quest completed · +${result.xp_earned} XP` : 'Quest completed'}</h2>
                        {challenge.lesson.learning_objective && (
                            <p><strong>Concept used:</strong> {challenge.lesson.learning_objective}</p>
                        )}
                    </div>
                    <div className="quest-complete-actions">
                        {result?.next_lesson && (
                            <Link className="button-primary" to={`/lessons/${result.next_lesson.id}`}>Next lesson <Icon name="arrow" /></Link>
                        )}
                        <Link className="button-secondary" to={`/courses/${challenge.lesson.course_id}`}>Back to course</Link>
                    </div>
                </section>
            )}
        </main>
    );
}
