import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
        maxOutputChars: 2000,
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
    id: 7,
    title: 'First movement',
    content: 'Move the character to the flag.',
    example_code: 'robot.move()',
    learning_objective: 'Move the character twice.',
    expected_output: null,
    order_number: 2,
    sandbox_mode: 'grid',
    world: {
        mode: 'grid',
        width: 3,
        height: 1,
        start: [0, 0],
        facing: 0,
        walls: [],
        goal: [2, 0],
        require_no_bumps: true,
    },
    completed: false,
    previous_lesson_id: 6,
    next_lesson_id: 8,
    next_lesson_unlocked: false,
    course: { id: 2, title: 'Python Foundations', language: 'python' },
    chapter: { id: 5, title: 'First Commands' },
    challenges: [],
};

const trace = [
    { t: 'move', x: 1, y: 0 },
    { t: 'move', x: 2, y: 0 },
];

function lessonResponse(overrides = {}) {
    return {
        data: { ...lesson },
        completion_token: 'signed-token',
        ...overrides,
    };
}

function renderLesson() {
    return render(
        <MemoryRouter initialEntries={['/lessons/7']}>
            <Routes>
                <Route element={<LessonPage />} path="/lessons/:lessonId" />
            </Routes>
        </MemoryRouter>,
    );
}

async function openLesson() {
    renderLesson();

    expect(await screen.findByRole('heading', { name: 'First movement' })).toBeInTheDocument();
    expect(await screen.findByLabelText('python editor')).toHaveValue('');
}

async function typeCode(code = 'robot.move()') {
    await userEvent.type(screen.getByLabelText('python editor'), code);
}

function character() {
    return /** @type {HTMLElement} */ (document.querySelector('.world-character'));
}

describe('LessonPage grid lessons in the browser', () => {
    beforeEach(() => {
        mockedUseAuth.mockReturnValue({ updateUser: vi.fn() });
        mockedApiRequest.mockReset();
        mockedRunPython.mockReset();
        mockedPreload.mockClear();
    });

    it('draws the world from the lesson config before any run', async () => {
        mockedApiRequest.mockResolvedValue(lessonResponse());

        await openLesson();

        expect(mockedPreload).toHaveBeenCalled();
        expect(screen.getByRole('img', { name: 'World: 3 by 1 cells' })).toBeInTheDocument();
        expect(document.querySelectorAll('.world-cell')).toHaveLength(3);
        expect(character().style.left).toBe('0%');
    });

    it('runs the prepared source and hands the stdout back for the trace', async () => {
        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/7') {
                return Promise.resolve(lessonResponse());
            }

            if (path === '/api/lessons/7/prepare') {
                return Promise.resolve({ source: 'WRAPPED SOURCE' });
            }

            if (path === '/api/lessons/7/complete') {
                return Promise.resolve({
                    success: true,
                    reason: null,
                    trace,
                    stdout: null,
                    lesson_completed: true,
                    xp_earned: 10,
                    lesson: { completed: true, next_lesson_id: 8, next_lesson_unlocked: true },
                });
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });
        mockedRunPython.mockResolvedValue({
            status: 'accepted',
            stdout: '\n##QUESTLINE##nonce{}',
            stderr: null,
            execution_time: 3,
        });

        await openLesson();
        await typeCode();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText('Goal reached')).toBeInTheDocument();
        expect(mockedRunPython).toHaveBeenCalledWith('WRAPPED SOURCE', expect.anything());
        expect(mockedApiRequest).toHaveBeenCalledWith('/api/lessons/7/prepare', {
            method: 'POST',
            body: { source_code: 'robot.move()' },
        });
        expect(mockedApiRequest).toHaveBeenCalledWith('/api/lessons/7/complete', {
            method: 'POST',
            body: { completion_token: 'signed-token', stdout: '\n##QUESTLINE##nonce{}' },
        });
        expect(mockedApiRequest).not.toHaveBeenCalledWith('/api/lessons/7/run', expect.anything());

        await waitFor(() => expect(character().style.left).toMatch(/^33\.3333333333333\d+%$/));
        await waitFor(() => expect(character().style.left).toMatch(/^66\.6666666666666\d+%$/));
        expect(character()).toHaveClass('is-at-goal');
    });

    it('shows why the world was not completed when the server rejects the trace', async () => {
        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/7') {
                return Promise.resolve(lessonResponse());
            }

            if (path === '/api/lessons/7/prepare') {
                return Promise.resolve({ source: 'WRAPPED SOURCE' });
            }

            if (path === '/api/lessons/7/complete') {
                return Promise.resolve({
                    success: false,
                    reason: 'The goal was not reached.',
                    trace: [{ t: 'move', x: 1, y: 0 }],
                    stdout: 'nearly',
                    lesson_completed: false,
                    xp_earned: 0,
                    lesson: { completed: false, next_lesson_id: 8, next_lesson_unlocked: false },
                });
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });
        mockedRunPython.mockResolvedValue({
            status: 'accepted',
            stdout: '\n##QUESTLINE##nonce{}',
            stderr: null,
            execution_time: 3,
        });

        await openLesson();
        await typeCode();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText('The goal was not reached.')).toBeInTheDocument();
        expect(screen.getByText('nearly')).toBeInTheDocument();
        await waitFor(() => expect(character().style.left).toMatch(/^33\.3333333333333\d+%$/));
    });

    it('falls back to the server runner when the lesson must be verified there', async () => {
        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/7') {
                return Promise.resolve(lessonResponse());
            }

            if (path === '/api/lessons/7/prepare') {
                return Promise.resolve({ source: 'WRAPPED SOURCE' });
            }

            if (path === '/api/lessons/7/complete') {
                return Promise.reject(new ApiError('Run your code in the sandbox.', 403, {}, {
                    error_code: 'verified_run_required',
                }));
            }

            if (path === '/api/lessons/7/run') {
                return Promise.resolve({
                    success: true,
                    lesson_completed: true,
                    xp_earned: 10,
                    stdout: null,
                    stderr: '',
                    reason: null,
                    trace,
                    execution_status: 'accepted',
                    next_lesson_id: 8,
                    next_lesson_unlocked: true,
                });
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });
        mockedRunPython.mockResolvedValue({
            status: 'accepted',
            stdout: '\n##QUESTLINE##nonce{}',
            stderr: null,
            execution_time: 3,
        });

        await openLesson();
        await typeCode();
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        expect(await screen.findByText('Goal reached')).toBeInTheDocument();
        expect(screen.getByText(
            'This lesson is checked on the server, so your code ran there instead.',
        )).toBeInTheDocument();
        expect(mockedApiRequest).toHaveBeenCalledWith('/api/lessons/7/run', expect.anything());
    });
});
