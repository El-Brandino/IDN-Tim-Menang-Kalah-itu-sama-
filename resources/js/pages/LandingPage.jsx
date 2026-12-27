import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Icon from '../components/Icon.jsx';
import Badge from '../components/ui/Badge.jsx';
import { ButtonLink } from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import { apiRequest } from '../api.js';

const processSteps = [
    {
        number: '01',
        icon: 'book',
        title: 'Learn the concept',
        description: 'Start with a focused lesson that explains one idea clearly, with an example you can read at your own pace.',
    },
    {
        number: '02',
        icon: 'code',
        title: 'Write real code',
        description: 'Apply the concept right away in a real editor with starter code, syntax highlighting, and a clear objective.',
    },
    {
        number: '03',
        icon: 'trophy',
        title: 'Solve the quest',
        description: 'Run your solution against the test suite. When the backend accepts it, your progress and rewards unlock.',
    },
];

const puzzleSteps = [
    {
        icon: 'target',
        title: 'Read the quest brief',
        description: 'Every challenge gives you instructions, a learning objective, and a starting point before you write a line.',
    },
    {
        icon: 'terminal',
        title: 'Build in the code editor',
        description: 'Work in a real Monaco editor with your language, starter code, and reset control available when you need them.',
    },
    {
        icon: 'play',
        title: 'Run against test cases',
        description: 'Your code is executed against the challenge tests. Output, test counts, and errors appear in the console.',
    },
    {
        icon: 'shield',
        title: 'Progress confirmed by the backend',
        description: 'A quest is only marked complete after the backend accepts it. Runner failures are reported separately from code errors.',
    },
];

const benefits = [
    {
        icon: 'route',
        title: 'A path you can follow',
        description: 'Chapters and lessons are ordered so each concept builds on the last one, with locked steps clearly marked.',
    },
    {
        icon: 'code',
        title: 'Practice, not just reading',
        description: 'Lessons connect to real coding quests, so you spend time writing code instead of only reviewing theory.',
    },
    {
        icon: 'chart',
        title: 'Progress you can see',
        description: 'Course completion, lesson status, attempts, XP, and level are saved to your account as you learn.',
    },
    {
        icon: 'trophy',
        title: 'Rewards that mean something',
        description: 'XP and achievements are tied to completed lessons and accepted challenges, not empty activity.',
    },
];

export default function LandingPage() {
    const location = useLocation();
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isMounted = true;
        setIsLoading(true);
        setError('');

        apiRequest('/api/courses')
            .then((response) => {
                if (isMounted) {
                    setCourses(response.data ?? []);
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
    }, [retry]);

    useEffect(() => {
        if (!location.hash) {
            return undefined;
        }

        const target = document.getElementById(location.hash.slice(1));
        if (!target) {
            return undefined;
        }

        const frame = window.requestAnimationFrame(() => {
            target.scrollIntoView({ block: 'start', behavior: 'smooth' });
        });

        return () => window.cancelAnimationFrame(frame);
    }, [location.hash]);

    const featuredCourses = courses.filter((course) => course.status === 'available').slice(0, 3);

    return (
        <div className="landing-page">
            <section className="landing-hero">
                <div className="landing-hero-copy">
                    <p className="eyebrow">
                        <span className="eyebrow-dot" />
                        Learn. Code. Progress.
                    </p>
                    <h1 className="type-display landing-hero-title">
                        Learn a Concept. <span className="landing-hero-highlight">Write Real Code.</span> Solve the Quest.
                    </h1>
                    <p className="landing-hero-description">
                        QuestLine turns programming lessons into guided quests. Study a concept, write real code in
                        your browser, and prove it works against real tests.
                    </p>
                    <div className="landing-hero-actions">
                        <ButtonLink size="lg" to="/register">
                            Start Learning <Icon name="arrow" />
                        </ButtonLink>
                        <ButtonLink size="lg" to="/courses" variant="secondary">
                            Explore courses
                        </ButtonLink>
                    </div>
                    <ul className="landing-hero-points">
                        <li>
                            <Icon name="check" /> Structured lessons with clear objectives
                        </li>
                        <li>
                            <Icon name="check" /> Real code editor and test-based quests
                        </li>
                        <li>
                            <Icon name="check" /> Saved progress, XP, and achievements
                        </li>
                    </ul>
                </div>

                <div aria-label="Illustration of a QuestLine coding quest" className="landing-hero-visual">
                    <div className="hero-code-card card card-elevated">
                        <div className="hero-code-top">
                            <span className="hero-code-dots" aria-hidden="true">
                                <span />
                                <span />
                                <span />
                            </span>
                            <span className="type-mono-label">Example quest</span>
                            <Badge variant="neutral">Python</Badge>
                        </div>
                        <div className="hero-code-body">
                            <p className="hero-code-lesson">
                                <Icon name="book" /> Lesson · Variables
                            </p>
                            <p className="hero-code-task">Store the robot&apos;s energy in a variable and print it.</p>
                            <pre className="hero-code-snippet">
                                <code>
                                    <span className="code-keyword">energy</span> = <span className="code-number">75</span>
                                    {'\n'}
                                    <span className="code-function">print</span>(energy)
                                </code>
                            </pre>
                        </div>
                        <div className="hero-code-footer">
                            <span>
                                <Icon name="book" /> Learn
                            </span>
                            <span aria-hidden="true">→</span>
                            <span>
                                <Icon name="code" /> Code
                            </span>
                            <span aria-hidden="true">→</span>
                            <span>
                                <Icon name="check" /> Verify
                            </span>
                            <span className="hero-code-xp">
                                <Icon name="bolt" /> +40 XP
                            </span>
                        </div>
                    </div>
                    <div className="hero-loop-card card">
                        <span aria-hidden="true" className="hero-loop-icon">
                            <Icon name="spark" />
                        </span>
                        <div>
                            <strong>One clear loop</strong>
                            <p>Learn a concept, write code, and let the backend confirm your progress.</p>
                        </div>
                    </div>
                </div>
            </section>

            <section aria-labelledby="process-heading" className="landing-section landing-process" id="process">
                <div className="landing-section-header">
                    <p className="eyebrow">
                        <span className="eyebrow-dot" />
                        How QuestLine works
                    </p>
                    <h2 className="section-title" id="process-heading">
                        A clear loop for learning by doing.
                    </h2>
                    <p className="section-subtitle">
                        Every QuestLine path follows the same rhythm, so you always know what to do next.
                    </p>
                </div>
                <div className="landing-step-grid">
                    {processSteps.map((step) => (
                        <article className="landing-step-card card" key={step.number}>
                            <div className="landing-step-top">
                                <span aria-hidden="true" className="landing-step-icon">
                                    <Icon name={step.icon} />
                                </span>
                                <span className="type-mono-label">{step.number}</span>
                            </div>
                            <h3 className="type-h3">{step.title}</h3>
                            <p>{step.description}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section aria-labelledby="paths-heading" className="landing-section landing-paths" id="paths">
                <div className="landing-section-header landing-section-header-row">
                    <div>
                        <p className="eyebrow">
                            <span className="eyebrow-dot" />
                            Featured learning paths
                        </p>
                        <h2 className="section-title" id="paths-heading">
                            Start with a path that fits.
                        </h2>
                        <p className="section-subtitle">
                            Explore the published courses currently available in QuestLine.
                        </p>
                    </div>
                    <Link className="text-link" to="/courses">
                        View all courses <Icon name="arrow" />
                    </Link>
                </div>

                {isLoading ? (
                    <LoadingState message="Loading learning paths…" />
                ) : error ? (
                    <ErrorState
                        message={error}
                        onRetry={() => setRetry((value) => value + 1)}
                        title="Learning paths are unavailable"
                    />
                ) : featuredCourses.length > 0 ? (
                    <div className="course-grid landing-course-grid">
                        {featuredCourses.map((course) => (
                            <CourseCard course={course} headingLevel={3} key={course.id} />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        description="Published courses will appear here as soon as they are ready."
                        icon="book"
                        title="No published courses yet"
                    />
                )}
            </section>

            <section aria-labelledby="puzzles-heading" className="landing-section landing-puzzles" id="puzzles">
                <div className="landing-puzzles-copy">
                    <p className="eyebrow">
                        <span className="eyebrow-dot" />
                        Real coding puzzles
                    </p>
                    <h2 className="section-title" id="puzzles-heading">
                        How a coding quest works.
                    </h2>
                    <p className="section-subtitle">
                        A quest is a real programming task connected to the lesson you just studied. You write the
                        solution and run it against test cases, with no simulated results.
                    </p>
                    <div className="landing-puzzle-steps">
                        {puzzleSteps.map((step, index) => (
                            <div className="landing-puzzle-step" key={step.title}>
                                <span aria-hidden="true" className="landing-puzzle-step-icon">
                                    <Icon name={step.icon} />
                                </span>
                                <div>
                                    <h3 className="type-h3">
                                        <span className="landing-puzzle-index">0{index + 1}</span> {step.title}
                                    </h3>
                                    <p>{step.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="landing-puzzle-visual">
                    <div className="card landing-terminal-card">
                        <div className="landing-terminal-top">
                            <span className="editor-file-dot" aria-hidden="true" />
                            <span className="type-mono-label">Execution flow</span>
                        </div>
                        <div className="landing-terminal-body">
                            <div className="landing-flow-row">
                                <span className="landing-flow-tag">01</span>
                                <div>
                                    <strong>Write your solution</strong>
                                    <p>Your code stays in the editor while you iterate.</p>
                                </div>
                            </div>
                            <div className="landing-flow-row">
                                <span className="landing-flow-tag">02</span>
                                <div>
                                    <strong>Run tests</strong>
                                    <p>Output and test counts arrive from the execution service.</p>
                                </div>
                            </div>
                            <div className="landing-flow-row landing-flow-row-success">
                                <span className="landing-flow-tag">
                                    <Icon name="check" />
                                </span>
                                <div>
                                    <strong>Backend confirms completion</strong>
                                    <p>XP and lesson progress update only after an accepted result.</p>
                                </div>
                            </div>
                            <div className="landing-flow-divider" />
                            <div className="landing-flow-row landing-flow-row-warning">
                                <span className="landing-flow-tag">
                                    <Icon name="alert" />
                                </span>
                                <div>
                                    <strong>Runner unavailable is separate</strong>
                                    <p>An execution outage is reported as a runner issue, not as a code error.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section aria-labelledby="benefits-heading" className="landing-section landing-benefits" id="benefits">
                <div className="landing-section-header">
                    <p className="eyebrow">
                        <span className="eyebrow-dot" />
                        Why QuestLine
                    </p>
                    <h2 className="section-title" id="benefits-heading">
                        Built for learning that sticks.
                    </h2>
                    <p className="section-subtitle">
                        Less passive watching, more structured practice with feedback at every step.
                    </p>
                </div>
                <div className="landing-benefit-grid">
                    {benefits.map((benefit) => (
                        <article className="landing-benefit-card card" key={benefit.title}>
                            <span aria-hidden="true" className="landing-benefit-icon">
                                <Icon name={benefit.icon} />
                            </span>
                            <div>
                                <h3 className="type-h3">{benefit.title}</h3>
                                <p>{benefit.description}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            <section aria-labelledby="cta-heading" className="landing-cta">
                <div className="landing-cta-card card card-elevated">
                    <div>
                        <p className="eyebrow">
                            <span className="eyebrow-dot" />
                            Your first quest starts here
                        </p>
                        <h2 className="section-title" id="cta-heading">
                            Start with a concept. Finish with working code.
                        </h2>
                        <p className="section-subtitle">
                            Create an account to save your progress, earn XP, and keep moving through your learning
                            path.
                        </p>
                    </div>
                    <div className="landing-cta-actions">
                        <ButtonLink size="lg" to="/register">
                            Start Learning <Icon name="arrow" />
                        </ButtonLink>
                        <ButtonLink size="lg" to="/courses" variant="secondary">
                            Browse courses
                        </ButtonLink>
                    </div>
                </div>
            </section>
        </div>
    );
}
