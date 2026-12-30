import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../api.js', async (importOriginal) => {
    const actual = /** @type {Record<string, unknown>} */ (await importOriginal());

    return { ...actual, apiRequest: vi.fn() };
});

vi.mock('../context/AuthContext.jsx', () => ({
    useAuth: vi.fn(),
}));

vi.mock('../components/CodeEditor.jsx', () => ({
    default: ({ language, onChange, value }) => (
        <textarea
            aria-label={`${language} editor`}
            onChange={(event) => onChange(event.target.value)}
            value={value}
        />
    ),
}));

vi.mock('../pyodideRunner.js', () => ({
    isPyodideReady: vi.fn(() => false),
    normalizeOutput: (value) => String(value ?? '').replace(/\r\n/g, '\n').replace(/\n+$/, ''),
    preloadPyodide: vi.fn(() => Promise.resolve(true)),
    pyodideConfig: vi.fn(() => ({
        enabled: true,
        indexUrl: 'https://cdn.example/pyodide/',
        timeoutMs: 5000,
        maxOutputChars: 64,
    })),
    runPython: vi.fn(),
}));

import { ApiError, apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { preloadPyodide, runPython } from '../pyodideRunner.js';
import LessonPage from './LessonPage.jsx';

const mockedApiRequest = vi.mocked(apiRequest);
const mockedUseAuth = vi.mocked(useAuth);
const mockedRunPython = vi.mocked(runPython);
const mockedPreload = vi.mocked(preloadPyodide);

const lesson = {
    id: 5,
    title: 'Say hello',
    content: 'Use print to say hello.',
    example_code: 'print("hello")',
    learning_objective: 'Print hello.',
    expected_output: 'hello',
    order_number: 1,
    sandbox_mode: 'output',
    completed: false,
    previous_lesson_id: null,
    next_lesson_id: 6,
    next_lesson_unlocked: false,
    course: { id: 2, title: 'Python Foundations', language: 'python' },
    chapter: { id: 1, title: 'Baby Steps' },
    challenges: [],
};

function acceptedRun() {
    return { status: 'accepted', stdout: 'hello\n', stderr: null, execution_time: 3 };
}

/**
 * @param {Record<string, any>} overrides
 * @returns {Record<string, any>}
 */
function lessonResponse(overrides = {}) {
    return {
        data: { ...lesson },
        completion_token: 'signed-token',
        ...overrides,
    };
}

function renderLesson() {
    return render(
        <MemoryRouter initialEntries={['/lessons/5']}>
            <Routes>
                <Route element={<LessonPage />} path="/lessons/:lessonId" />
            </Routes>
        </MemoryRouter>,
    );
}

async function openLesson() {
    renderLesson();

    expect(await screen.findByRole('heading', { name: 'Say hello' })).toBeInTheDocument();
    expect(await screen.findByLabelText('python editor')).toHaveValue('');
    expect(screen.getByText('print("hello")')).toBeInTheDocument();
}

describe('LessonPage browser Python', () => {
    let container;

    beforeEach(() => {
        mockedUseAuth.mockReturnValue({ updateUser: vi.fn() });
        mockedApiRequest.mockReset();
        mockedRunPython.mockReset();
        mockedPreload.mockClear();

        container = document.createElement('div');
        container.id = 'app';
        document.body.append(container);
    });

    afterEach(() => {
        container.remove();
    });

    it('starts downloading the runtime as soon as the lesson opens', async () => {
        mockedApiRequest.mockResolvedValue(lessonResponse());

        await openLesson();

        expect(mockedPreload).toHaveBeenCalledWith({
            enabled: true,
            indexUrl: 'https://cdn.example/pyodide/',
            timeoutMs: 5000,
            maxOutputChars: 64,
        });
    });

    it('posts the completion token that came with the lesson page', async () => {
        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5') {
                return Promise.resolve(lessonResponse());
            }

            if (path === '/api/lessons/5/complete') {
                return Promise.resolve({
                    lesson: { completed: true, next_lesson_id: 6, next_lesson_unlocked: true },
                    xp_earned: 10,
                });
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });
        mockedRunPython.mockResolvedValue(acceptedRun());

        await openLesson();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText('Goal reached')).toBeInTheDocument();
        expect(mockedApiRequest).toHaveBeenCalledWith('/api/lessons/5/complete', {
            method: 'POST',
            body: { completion_token: 'signed-token', stdout: 'hello\n' },
        });
        expect(mockedApiRequest).not.toHaveBeenCalledWith(
            '/api/lessons/5/run',
            expect.anything(),
        );
    });

    it('refreshes the lesson once when the server no longer accepts the token', async () => {
        let completeCalls = 0;

        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5') {
                return Promise.resolve(lessonResponse());
            }

            if (path === '/api/lessons/5/complete') {
                completeCalls += 1;

                if (completeCalls === 1) {
                    return Promise.reject(new ApiError('Reload the lesson.', 403, {}, {
                        error_code: 'completion_token_invalid',
                    }));
                }

                return Promise.resolve({
                    lesson: { completed: true, next_lesson_id: null, next_lesson_unlocked: false },
                    xp_earned: 10,
                });
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });
        mockedRunPython.mockResolvedValue(acceptedRun());

        await openLesson();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText('Goal reached')).toBeInTheDocument();

        const lessonLoads = mockedApiRequest.mock.calls.filter(([path]) => path === '/api/lessons/5');
        const completions = mockedApiRequest.mock.calls.filter(
            ([path]) => path === '/api/lessons/5/complete',
        );

        expect(lessonLoads).toHaveLength(2);
        expect(completions).toHaveLength(2);
        expect(completions[0][1]).toMatchObject({ body: { completion_token: 'signed-token' } });
        expect(completions[1][1]).toMatchObject({ body: { completion_token: 'signed-token' } });
    });

    it('falls back to the server runner when the lesson must be verified there', async () => {
        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5') {
                return Promise.resolve(lessonResponse());
            }

            if (path === '/api/lessons/5/complete') {
                return Promise.reject(new ApiError('Run your code in the sandbox.', 403, {}, {
                    error_code: 'verified_run_required',
                }));
            }

            if (path === '/api/lessons/5/run') {
                return Promise.resolve({
                    success: true,
                    lesson_completed: true,
                    xp_earned: 10,
                    stdout: 'hello\n',
                    stderr: '',
                    reason: null,
                    execution_status: 'accepted',
                    next_lesson_id: null,
                    next_lesson_unlocked: false,
                });
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });
        mockedRunPython.mockResolvedValue(acceptedRun());

        await openLesson();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText('Goal reached')).toBeInTheDocument();
        expect(screen.getByText(
            'This lesson is checked on the server, so your code ran there instead.',
        )).toBeInTheDocument();
        expect(mockedApiRequest).toHaveBeenCalledWith('/api/lessons/5/run', expect.anything());
    });

    it('tells the learner why browser Python failed before falling back', async () => {
        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5/run') {
                return Promise.resolve({
                    success: true,
                    lesson_completed: true,
                    xp_earned: 10,
                    stdout: 'hello\n',
                    stderr: '',
                    reason: null,
                    execution_status: 'accepted',
                    next_lesson_id: null,
                    next_lesson_unlocked: false,
                });
            }

            return Promise.resolve(lessonResponse());
        });
        mockedRunPython.mockRejectedValue(Object.assign(
            new Error('The Python runtime did not load in time.'),
            { code: 'pyodide_unavailable' },
        ));

        await openLesson();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText(
            /Browser Python is unavailable \(The Python runtime did not load in time\.\)/,
        )).toBeInTheDocument();
        expect(mockedApiRequest).toHaveBeenCalledWith('/api/lessons/5/run', expect.anything());
    });

    it('tells the learner the runtime is still loading on the first run', async () => {
        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5/complete') {
                return Promise.resolve({
                    lesson: { completed: true, next_lesson_id: null, next_lesson_unlocked: false },
                    xp_earned: 10,
                });
            }

            return Promise.resolve(lessonResponse());
        });
        mockedRunPython.mockResolvedValue(acceptedRun());

        await openLesson();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText('Loading the Python runtime, about 10 MB this once…'))
            .toBeInTheDocument();
        expect(await screen.findByText('Goal reached')).toBeInTheDocument();
    });
});
