import { useCallback, useEffect, useState } from 'react';
import { apiRequest, isAbortError } from '../api.js';

/**
 * @typedef {object} UseFetchOptions
 * @property {boolean} [enabled]
 */

/**
 * @typedef {object} UseFetchState
 * @property {string | null | undefined} path
 * @property {unknown} data
 * @property {string | null} error
 * @property {string | null} errorCode
 * @property {boolean} isLoading
 */

/**
 * GET-focused data fetching hook with loading/error state, abort handling,
 * and reload support.
 *
 * @param {string | null | undefined} path
 * @param {UseFetchOptions} [options]
 * @returns {{
 *   data: any,
 *   error: string | null,
 *   errorCode: string | null,
 *   isLoading: boolean,
 *   reload: () => void,
 *   setData: (updater: unknown) => void,
 * }}
 */
export default function useFetch(path, options = {}) {
    const { enabled = true } = options;
    const shouldFetch = Boolean(enabled && path);
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState(
        /** @returns {UseFetchState} */ () => ({
            path,
            data: null,
            error: null,
            errorCode: null,
            isLoading: shouldFetch,
        }),
    );

    useEffect(() => {
        if (!shouldFetch || !path) {
            return undefined;
        }

        const controller = new AbortController();
        let isActive = true;

        setState((previous) => ({
            path,
            data: previous.path === path ? previous.data : null,
            error: null,
            errorCode: null,
            isLoading: true,
        }));

        apiRequest(path, { signal: controller.signal })
            .then((response) => {
                if (isActive) {
                    setState({ path, data: response, error: null, errorCode: null, isLoading: false });
                }
            })
            .catch((requestError) => {
                if (!isActive || isAbortError(requestError)) {
                    return;
                }

                setState({
                    path,
                    data: null,
                    error: requestError?.message ?? 'Something went wrong. Please try again.',
                    errorCode: requestError?.code ?? null,
                    isLoading: false,
                });
            });

        return () => {
            isActive = false;
            controller.abort();
        };
    }, [attempt, path, shouldFetch]);

    const reload = useCallback(() => {
        setAttempt((value) => value + 1);
        if (shouldFetch) {
            setState((previous) => ({ ...previous, error: null, errorCode: null, isLoading: true }));
        }
    }, [shouldFetch]);

    const setData = useCallback((updater) => {
        setState((previous) => ({
            ...previous,
            data:
                typeof updater === 'function'
                    ? /** @type {(current: unknown) => unknown} */ (updater)(previous.data)
                    : updater,
        }));
    }, []);

    const matchesPath = state.path === path;

    return {
        data: matchesPath ? state.data : null,
        error: matchesPath ? state.error : null,
        errorCode: matchesPath ? state.errorCode : null,
        isLoading: shouldFetch && (!matchesPath || state.isLoading),
        reload,
        setData,
    };
}
