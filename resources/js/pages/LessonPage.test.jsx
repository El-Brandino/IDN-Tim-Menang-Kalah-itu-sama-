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

import { ApiError, apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import LessonPage from './LessonPage.jsx';

const mockedApiRequest = vi.mocked(apiRequest);
const mockedUseAuth = vi.mocked(useAuth);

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

describe('LessonPage', () => {
    let updateUser;

    beforeEach(() => {
        updateUser = vi.fn();
        mockedUseAuth.mockReturnValue({ updateUser });
        mockedApiRequest.mockReset();
    });

    it('unlocks the next lesson from the run response and updates the user', async () => {
        const updatedUser = { id: 1, name: 'Ada', email: 'ada@example.com', xp: 50, level: 1 };

        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5') {
                return Promise.resolve({ data: { ...lesson } });
            }

            if (path === '/api/lessons/5/run') {
                return Promise.resolve({
                    success: true,
                    lesson_completed: true,
                    xp_earned: 50,
                    stdout: 'hello\n',
                    stderr: '',
                    reason: null,
                    execution_status: 'accepted',
                    next_lesson_id: 6,
                    next_lesson_unlocked: true,
                });
            }

            if (path === '/api/user') {
                return Promise.resolve({ user: updatedUser });
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });

        await openLesson();

        expect(document.title).toBe('Say hello | QuestLine');
        expect(screen.getByText('Locked')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Next' })).not.toBeInTheDocument();

        await userEvent.type(screen.getByLabelText('python editor'), 'print("hello")');
        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        const nextLink = await screen.findByRole('link', { name: 'Next' });

        expect(nextLink).toHaveAttribute('href', '/lessons/6');
        expect(screen.queryByText('Locked')).not.toBeInTheDocument();
        expect(screen.getByText('Goal reached')).toBeInTheDocument();
        expect(screen.getByText('Lesson completed. +50 XP earned.')).toBeInTheDocument();
        expect(
            screen.getByText(/Goal reached\. Lesson completed\. \+50 XP earned\./),
        ).toBeInTheDocument();

        await waitFor(() => expect(updateUser).toHaveBeenCalledWith(updatedUser));

        const runCall = mockedApiRequest.mock.calls.find(([path]) => path === '/api/lessons/5/run');

        expect(runCall[1]).toMatchObject({
            method: 'POST',
            body: { source_code: 'print("hello")' },
        });
    });

    it('reports runner failures as warnings rather than learner code errors', async () => {
        const runnerError = new ApiError('Code execution is temporarily unavailable.', 503, {}, {
            error_code: 'runner_provider_error',
            retryable: true,
        });

        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5') {
                return Promise.resolve({ data: { ...lesson } });
            }

            if (path === '/api/lessons/5/run') {
                return Promise.reject(runnerError);
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });

        await openLesson();

        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        const tag = await screen.findByText('[WARN]');
        const line = tag.closest('li');

        expect(line).toHaveClass('console-line-warn');
        expect(line).toHaveTextContent(
            'Runner issue, not a code error. Code execution is temporarily unavailable.',
        );
        expect(screen.queryByText('[ERROR]')).not.toBeInTheDocument();
        expect(document.querySelector('.lesson-console-status')).toHaveTextContent(
            'Runner unavailable',
        );
        expect(screen.getByText('Locked')).toBeInTheDocument();
    });

    it('keeps learner code failures as console errors', async () => {
        const runtimeError = new ApiError('Runtime error', 200, {}, {
            error_code: 'runtime_error',
        });

        mockedApiRequest.mockImplementation((path) => {
            if (path === '/api/lessons/5') {
                return Promise.resolve({ data: { ...lesson } });
            }

            if (path === '/api/lessons/5/run') {
                return Promise.reject(runtimeError);
            }

            return Promise.reject(new Error(`Unexpected request: ${path}`));
        });

        await openLesson();

        await userEvent.click(screen.getByRole('button', { name: 'Run code' }));

        const tag = await screen.findByText('[ERROR]');
        const line = tag.closest('li');

        expect(line).toHaveClass('console-line-error');
        expect(line).toHaveTextContent('Runtime error');
        expect(screen.queryByText('[WARN]')).not.toBeInTheDocument();
        expect(document.querySelector('.lesson-console-status')).toHaveTextContent('Runtime error');
    });

    it('shows the locked state without a retry action when the lesson is locked', async () => {
        mockedApiRequest.mockRejectedValue(
            new ApiError('Complete the previous lesson first.', 403, {}, {
                error_code: 'lesson_locked',
            }),
        );

        renderLesson();

        expect(await screen.findByRole('heading', { name: 'Lesson locked' })).toBeInTheDocument();
        expect(screen.getByText('Complete the previous lesson first.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to courses' })).toHaveAttribute(
            'href',
            '/courses',
        );
    });
});
