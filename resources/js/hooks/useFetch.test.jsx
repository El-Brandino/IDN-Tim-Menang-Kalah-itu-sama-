import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../api.js', async (importOriginal) => {
    const actual = /** @type {Record<string, unknown>} */ (await importOriginal());

    return { ...actual, apiRequest: vi.fn() };
});

import { apiRequest } from '../api.js';
import useFetch from './useFetch.js';

const mockedApiRequest = vi.mocked(apiRequest);

describe('useFetch', () => {
    beforeEach(() => {
        mockedApiRequest.mockReset();
    });

    it('loads data for the path and passes an abort signal', async () => {
        mockedApiRequest.mockResolvedValue({ data: [1, 2] });

        const { result } = renderHook(() => useFetch('/api/items'));

        expect(result.current.isLoading).toBe(true);
        expect(result.current.data).toBeNull();
        expect(result.current.error).toBeNull();

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.data).toEqual({ data: [1, 2] });
        expect(result.current.error).toBeNull();
        expect(result.current.errorCode).toBeNull();

        expect(mockedApiRequest).toHaveBeenCalledTimes(1);
        const [path, options] = mockedApiRequest.mock.calls[0];

        expect(path).toBe('/api/items');
        expect(options.signal).toBeInstanceOf(AbortSignal);
        expect(options.signal.aborted).toBe(false);
    });

    it('exposes the message and error code when the request fails', async () => {
        const failure = Object.assign(new Error('Runner unavailable.'), {
            code: 'runner_provider_error',
        });

        mockedApiRequest.mockRejectedValue(failure);

        const { result } = renderHook(() => useFetch('/api/fail'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.data).toBeNull();
        expect(result.current.error).toBe('Runner unavailable.');
        expect(result.current.errorCode).toBe('runner_provider_error');
    });

    it('falls back to a generic error message for non-Error rejections', async () => {
        mockedApiRequest.mockRejectedValue({});

        const { result } = renderHook(() => useFetch('/api/fail'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.error).toBe('Something went wrong. Please try again.');
        expect(result.current.errorCode).toBeNull();
    });

    it('aborts the request on unmount and ignores the abort as an error', async () => {
        let capturedSignal = null;

        mockedApiRequest.mockImplementation((_path, { signal }) => {
            capturedSignal = signal;

            return new Promise((_resolve, reject) => {
                signal.addEventListener('abort', () => {
                    reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
                });
            });
        });

        const { result, unmount } = renderHook(() => useFetch('/api/slow'));

        expect(result.current.isLoading).toBe(true);
        expect(capturedSignal).not.toBeNull();

        unmount();

        expect(capturedSignal.aborted).toBe(true);
    });

    it('masks stale data, aborts the previous request, and loads the new path when path changes', async () => {
        const requests = [];

        mockedApiRequest.mockImplementation(
            (path, { signal }) =>
                new Promise((resolve) => {
                    requests.push({ path, signal, resolve });
                }),
        );

        const { result, rerender } = renderHook(({ path }) => useFetch(path), {
            initialProps: { path: '/api/a' },
        });

        await waitFor(() => expect(requests).toHaveLength(1));

        await act(async () => {
            requests[0].resolve({ path: '/api/a' });
        });
        await waitFor(() => expect(result.current.data).toEqual({ path: '/api/a' }));

        rerender({ path: '/api/b' });

        expect(result.current.isLoading).toBe(true);
        expect(result.current.data).toBeNull();

        await waitFor(() => expect(requests).toHaveLength(2));

        expect(requests[0].signal.aborted).toBe(true);

        await act(async () => {
            requests[1].resolve({ path: '/api/b' });
        });
        await waitFor(() => expect(result.current.data).toEqual({ path: '/api/b' }));
        expect(result.current.isLoading).toBe(false);
    });

    it('reloads the request and clears a previous error', async () => {
        mockedApiRequest.mockRejectedValueOnce(new Error('Nope')).mockResolvedValueOnce({ ok: true });

        const { result } = renderHook(() => useFetch('/api/retry'));

        await waitFor(() => expect(result.current.error).toBe('Nope'));

        act(() => {
            result.current.reload();
        });

        await waitFor(() => expect(result.current.data).toEqual({ ok: true }));

        expect(result.current.error).toBeNull();
        expect(result.current.isLoading).toBe(false);
        expect(mockedApiRequest).toHaveBeenCalledTimes(2);
        expect(mockedApiRequest.mock.calls[1][0]).toBe('/api/retry');
    });

    it('updates data through setData with a value or an updater function', async () => {
        mockedApiRequest.mockResolvedValue({ count: 1 });

        const { result } = renderHook(() => useFetch('/api/counter'));

        await waitFor(() => expect(result.current.data).toEqual({ count: 1 }));

        act(() => {
            result.current.setData((current) => ({ count: current.count + 1 }));
        });
        expect(result.current.data).toEqual({ count: 2 });

        act(() => {
            result.current.setData({ count: 10 });
        });
        expect(result.current.data).toEqual({ count: 10 });
    });

    it('does not fetch when disabled or when the path is null', () => {
        const { result, rerender } = renderHook(({ path, enabled }) => useFetch(path, { enabled }), {
            initialProps: { path: '/api/items', enabled: false },
        });

        expect(result.current.isLoading).toBe(false);
        expect(result.current.data).toBeNull();
        expect(mockedApiRequest).not.toHaveBeenCalled();

        rerender({ path: null, enabled: true });

        expect(result.current.isLoading).toBe(false);
        expect(mockedApiRequest).not.toHaveBeenCalled();
    });
});
