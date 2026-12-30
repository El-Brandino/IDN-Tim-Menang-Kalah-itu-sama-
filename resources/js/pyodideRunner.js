/**
 * Browser-side Python execution for lessons.
 *
 * Learner code runs inside a Web Worker through Pyodide so the Run button
 * answers without a server round trip, and so a runaway loop can be terminated
 * instead of freezing the page. Challenges stay on the server because their
 * hidden tests must never reach the browser.
 */

import workerSource from './pyodideWorker.js?raw';

const CONTAINER_ID = 'app';
const DEFAULT_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
const DEFAULT_TIMEOUT_SECONDS = 5;
const DEFAULT_MAX_OUTPUT_CHARS = 2000;
const RUNTIME_LOAD_BUDGET_MS = 30000;

/**
 * @typedef {object} PyodideOptions
 * @property {string} indexUrl
 * @property {number} timeoutMs
 * @property {number} maxOutputChars
 */

/**
 * @typedef {object} RunResult
 * @property {string} status
 * @property {string} stdout
 * @property {string | null} stderr
 * @property {number | null} execution_time
 */

/**
 * @typedef {object} ActiveRun
 * @property {number} runId
 * @property {() => void} armRunBudget
 * @property {(value: RunResult) => void} resolve
 * @property {(reason: Error) => void} reject
 */

/** @type {Worker | null} */
let worker = null;
/** @type {ActiveRun | null} */
let activeRun = null;
let runSequence = 0;
/** @type {boolean} */
let runtimeReady = false;
/** @type {Promise<boolean> | null} */
let readyPromise = null;
/** @type {((ready: boolean) => void) | null} */
let readyResolve = null;

/**
 * Read the runtime flags Blade rendered onto the app container.
 *
 * @returns {PyodideOptions & { enabled: boolean }}
 */
export function pyodideConfig() {
    const container = document.getElementById(CONTAINER_ID);
    const defaults = {
        enabled: false,
        indexUrl: DEFAULT_INDEX_URL,
        timeoutMs: DEFAULT_TIMEOUT_SECONDS * 1000,
        maxOutputChars: DEFAULT_MAX_OUTPUT_CHARS,
    };

    if (container === null) {
        return defaults;
    }

    const enabled = container.getAttribute('data-pyodide-enabled');
    if (enabled === null) {
        return defaults;
    }

    return {
        enabled: enabled === '1',
        indexUrl: container.getAttribute('data-pyodide-index-url') ?? defaults.indexUrl,
        timeoutMs: readPositiveNumber(container.getAttribute('data-pyodide-timeout'), DEFAULT_TIMEOUT_SECONDS) * 1000,
        maxOutputChars: readPositiveNumber(container.getAttribute('data-pyodide-max-output'), DEFAULT_MAX_OUTPUT_CHARS),
    };
}

/**
 * @param {string | null} raw
 * @param {number} fallback
 * @returns {number}
 */
function readPositiveNumber(raw, fallback) {
    const value = Number(raw);

    return Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * Mirror App\Services\LessonSandboxService::normalize() so the browser and the
 * server agree on what counts as matching output.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeOutput(value) {
    return String(value ?? '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
}

/**
 * Whether the shared worker already holds a loaded runtime.
 *
 * @returns {boolean}
 */
export function isPyodideReady() {
    return runtimeReady;
}

/**
 * Start downloading the Python runtime before the learner asks for it.
 *
 * The download is about 10 MB, so a lesson page that begins it as soon as it
 * opens usually finishes while the learner is still reading. A cached runtime
 * resolves immediately, which makes repeat visits invisible.
 *
 * @param {PyodideOptions} options
 * @returns {Promise<boolean>} whether the runtime is ready
 */
export function preloadPyodide(options) {
    if (typeof Worker === 'undefined') {
        return Promise.resolve(false);
    }

    if (runtimeReady) {
        return Promise.resolve(true);
    }

    const waiting = whenRuntimeReady();

    try {
        ensureWorker().postMessage({
            warm: true,
            indexUrl: options.indexUrl,
            maxOutputChars: options.maxOutputChars,
        });
    } catch (error) {
        console.error('[pyodide] could not start the worker:', error);
        settleReady(false);

        return Promise.resolve(false);
    }

    return waiting;
}

/**
 * A promise that settles once the worker reports a loaded runtime, or as soon
 * as the worker is discarded because it never got there.
 *
 * @returns {Promise<boolean>}
 */
function whenRuntimeReady() {
    if (runtimeReady) {
        return Promise.resolve(true);
    }

    if (readyPromise === null) {
        readyPromise = new Promise((resolve) => {
            readyResolve = resolve;
        });
    }

    return readyPromise;
}

/**
 * @param {boolean} ready
 * @returns {void}
 */
function settleReady(ready) {
    runtimeReady = ready;

    if (readyResolve !== null) {
        readyResolve(ready);
        readyResolve = null;
    }

    readyPromise = null;
}

/**
 * Run a Python program in the shared worker.
 *
 * The runtime download gets its own budget so a first run on a slow connection
 * is not mistaken for runaway code; once the worker reports it is ready the
 * budget switches to the learner's execution limit.
 *
 * @param {string} source
 * @param {PyodideOptions} options
 * @returns {Promise<RunResult>}
 */
export function runPython(source, options) {
    if (typeof Worker === 'undefined') {
        return Promise.reject(unavailable('This browser cannot run Python in the background.'));
    }

    return new Promise((resolve, reject) => {
        const runId = ++runSequence;
        /** @type {ReturnType<typeof setTimeout> | null} */
        let timer = null;

        const finish = (discard, action) => {
            if (timer !== null) {
                clearTimeout(timer);
                timer = null;
            }

            activeRun = null;

            if (discard) {
                discardWorker();
            }

            action();
        };

        const armTimer = (milliseconds, action) => {
            if (timer !== null) {
                clearTimeout(timer);
            }

            timer = setTimeout(() => finish(true, action), milliseconds);
        };

        armTimer(RUNTIME_LOAD_BUDGET_MS, () => {
            console.error(`[pyodide] runtime was not ready within ${RUNTIME_LOAD_BUDGET_MS} ms`);
            reject(unavailable('The Python runtime did not load in time.'));
        });

        activeRun = {
            runId,
            armRunBudget: () =>
                armTimer(options.timeoutMs, () =>
                    resolve({
                        status: 'time_limit',
                        stdout: '',
                        stderr: null,
                        execution_time: options.timeoutMs,
                    }),
                ),
            resolve: (value) => finish(false, () => resolve(value)),
            reject: (reason) => finish(true, () => reject(reason)),
        };

        try {
            ensureWorker().postMessage({
                runId,
                source,
                indexUrl: options.indexUrl,
                maxOutputChars: options.maxOutputChars,
            });
        } catch (error) {
            console.error('[pyodide] could not start the worker:', error);
            finish(true, () => reject(unavailable(String(error?.message ?? error))));
        }
    });
}

/**
 * Spawn the worker that owns the Python runtime.
 *
 * In development the page comes from Laravel while the worker script comes
 * from Vite, and a worker must be same-origin, so the source is embedded and
 * started from a blob. Production keeps the bundled worker URL.
 *
 * Both are module workers: Pyodide's loader refuses a classic worker, so
 * `importScripts()` must not exist in the worker global scope.
 *
 * @returns {Worker}
 */
function ensureWorker() {
    if (worker === null) {
        worker = createWorker();
        worker.onmessage = handleMessage;
        worker.onerror = handleWorkerError;
    }

    return worker;
}

/**
 * @returns {Worker}
 */
function createWorker() {
    const blobUrl = devWorkerUrl();

    if (blobUrl !== null) {
        const embedded = new Worker(blobUrl, { type: 'module' });
        console.info('[pyodide] worker started from embedded source');

        return embedded;
    }

    const bundled = new Worker(new URL('./pyodideWorker.js', import.meta.url), { type: 'module' });
    console.info('[pyodide] worker started from the bundled asset');

    return bundled;
}

/**
 * A same-origin blob URL holding the worker source, or null when the bundled
 * worker URL is the right choice.
 *
 * @returns {string | null}
 */
function devWorkerUrl() {
    if (! import.meta.env.DEV) {
        return null;
    }

    if (
        typeof Blob === 'undefined'
        || typeof URL === 'undefined'
        || typeof URL.createObjectURL !== 'function'
    ) {
        return null;
    }

    return URL.createObjectURL(
        new Blob([workerSource], { type: 'text/javascript' }),
    );
}

function discardWorker() {
    if (worker !== null) {
        worker.terminate();
        worker = null;
    }

    settleReady(false);
}

/**
 * @param {MessageEvent} event
 * @returns {void}
 */
function handleMessage(event) {
    const data = event.data;

    if (data.phase === 'ready') {
        if (! runtimeReady) {
            console.info('[pyodide] runtime ready');
        }

        settleReady(true);

        if (activeRun !== null && activeRun.runId === data.runId) {
            activeRun.armRunBudget();
        }

        return;
    }

    if (data.status === 'unavailable') {
        const reason = String(data.error ?? 'The Python runtime is unavailable.');
        console.error('[pyodide] runtime unavailable:', reason);

        if (activeRun !== null && activeRun.runId === data.runId) {
            activeRun.reject(unavailable(reason));
        } else {
            settleReady(false);
        }

        return;
    }

    if (activeRun === null || activeRun.runId !== data.runId) {
        return;
    }

    activeRun.resolve({
        status: data.status,
        stdout: data.stdout ?? '',
        stderr: data.stderr ?? null,
        execution_time: data.execution_time ?? null,
    });
}

/**
 * @param {ErrorEvent} event
 * @returns {void}
 */
function handleWorkerError(event) {
    console.error('[pyodide] worker error:', event.message || 'no message');

    if (activeRun === null) {
        settleReady(false);

        return;
    }

    activeRun.reject(unavailable(event.message || 'The Python worker stopped unexpectedly.'));
}

/**
 * @param {string} message
 * @returns {Error & { code: string }}
 */
function unavailable(message) {
    return Object.assign(new Error(message), { code: 'pyodide_unavailable' });
}
