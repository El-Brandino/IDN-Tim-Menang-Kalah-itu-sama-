import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** @type {typeof import('./pyodideRunner.js')} */
let runner;

/** @type {FakeWorker[]} */
const spawned = [];

class FakeWorker {
    /** @type {any} */
    onmessage = null;
    /** @type {any} */
    onerror = null;
    /** @type {boolean} */
    terminated = false;
    /** @type {any} */
    lastMessage = null;
    /** @type {any} */
    spawnUrl = null;
    /** @type {any} */
    spawnOptions = null;

    constructor(/** @type {any} */ spawnUrl, /** @type {any} */ spawnOptions = null) {
        this.spawnUrl = spawnUrl;
        this.spawnOptions = spawnOptions;
        spawned.push(this);
    }

    /**
     * @param {any} message
     * @returns {void}
     */
    postMessage(message) {
        this.lastMessage = message;
    }

    /** @returns {void} */
    terminate() {
        this.terminated = true;
    }

    /**
     * @param {any} data
     * @returns {void}
     */
    emit(data) {
        this.onmessage?.({ data });
    }
}

const options = {
    indexUrl: 'https://cdn.example/pyodide/',
    timeoutMs: 5000,
    maxOutputChars: 64,
};

const originalWorker = globalThis.Worker;

/**
 * The runner caches its worker, so every test imports a fresh module.
 *
 * @returns {void}
 */
function useFakeWorker() {
    globalThis.Worker = /** @type {any} */ (FakeWorker);
}

beforeEach(async () => {
    vi.resetModules();
    spawned.length = 0;
    runner = await import('./pyodideRunner.js');
});

afterEach(() => {
    globalThis.Worker = originalWorker;
    vi.useRealTimers();
});

describe('pyodideConfig', () => {
    it('stays disabled when the page rendered no flags', () => {
        expect(runner.pyodideConfig()).toEqual({
            enabled: false,
            indexUrl: 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/',
            timeoutMs: 5000,
            maxOutputChars: 2000,
        });
    });

    it('reads the flags Blade rendered onto the app container', () => {
        const container = document.createElement('div');
        container.id = 'app';
        container.setAttribute('data-pyodide-enabled', '1');
        container.setAttribute('data-pyodide-index-url', 'https://cdn.example/pyodide/');
        container.setAttribute('data-pyodide-timeout', '12');
        container.setAttribute('data-pyodide-max-output', '64');
        document.body.append(container);

        expect(runner.pyodideConfig()).toEqual({
            enabled: true,
            indexUrl: 'https://cdn.example/pyodide/',
            timeoutMs: 12000,
            maxOutputChars: 64,
        });

        container.remove();
    });

    it('ignores flags that are not usable numbers', () => {
        const container = document.createElement('div');
        container.id = 'app';
        container.setAttribute('data-pyodide-enabled', '0');
        container.setAttribute('data-pyodide-timeout', 'soon');
        container.setAttribute('data-pyodide-max-output', '-4');
        document.body.append(container);

        expect(runner.pyodideConfig()).toEqual({
            enabled: false,
            indexUrl: 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/',
            timeoutMs: 5000,
            maxOutputChars: 2000,
        });

        container.remove();
    });
});

describe('normalizeOutput', () => {
    it('normalizes line endings and trailing newlines like the server', () => {
        expect(runner.normalizeOutput('hi\r\n')).toBe('hi');
        expect(runner.normalizeOutput('a\rb\n\n')).toBe('a\nb');
        expect(runner.normalizeOutput('same')).toBe('same');
    });

    it('treats a missing value as empty output', () => {
        expect(runner.normalizeOutput(null)).toBe('');
        expect(runner.normalizeOutput(undefined)).toBe('');
    });
});

describe('runPython', () => {
    it('rejects when the browser cannot spawn a worker', async () => {
        await expect(runner.runPython('print(1)', options)).rejects.toMatchObject({
            code: 'pyodide_unavailable',
        });
        expect(spawned).toHaveLength(0);
    });

    it('hands the program to the worker and resolves with its result', async () => {
        useFakeWorker();

        const pending = runner.runPython('print("hi")', options);
        const worker = spawned[0];
        const { runId } = worker.lastMessage;

        expect(worker.lastMessage).toMatchObject({
            source: 'print("hi")',
            indexUrl: options.indexUrl,
            maxOutputChars: options.maxOutputChars,
        });

        worker.emit({ runId, phase: 'ready' });
        worker.emit({ runId, status: 'accepted', stdout: 'hi\n', stderr: null, execution_time: 12 });

        await expect(pending).resolves.toEqual({
            status: 'accepted',
            stdout: 'hi\n',
            stderr: null,
            execution_time: 12,
        });
        expect(worker.terminated).toBe(false);
    });

    it('keeps the worker alive so later runs do not reload the runtime', async () => {
        useFakeWorker();

        const first = runner.runPython('print(1)', options);
        const worker = spawned[0];
        worker.emit({ runId: worker.lastMessage.runId, phase: 'ready' });
        worker.emit({
            runId: worker.lastMessage.runId,
            status: 'accepted',
            stdout: '1\n',
            stderr: null,
            execution_time: 1,
        });
        await first;

        const second = runner.runPython('print(2)', options);

        expect(spawned).toHaveLength(1);

        worker.emit({ runId: worker.lastMessage.runId, phase: 'ready' });
        worker.emit({
            runId: worker.lastMessage.runId,
            status: 'accepted',
            stdout: '2\n',
            stderr: null,
            execution_time: 1,
        });

        await expect(second).resolves.toMatchObject({ stdout: '2\n' });
        expect(spawned).toHaveLength(1);
    });

    it('terminates a run that outlives its budget', async () => {
        vi.useFakeTimers();
        useFakeWorker();

        const pending = runner.runPython('while True: pass', options);
        const worker = spawned[0];

        worker.emit({ runId: worker.lastMessage.runId, phase: 'ready' });
        await vi.advanceTimersByTimeAsync(options.timeoutMs);

        await expect(pending).resolves.toMatchObject({ status: 'time_limit' });
        expect(worker.terminated).toBe(true);
    });

    it('reports the runtime as unavailable when it never finishes loading', async () => {
        vi.useFakeTimers();
        useFakeWorker();

        const pending = runner.runPython('print(1)', options);
        const rejection = expect(pending).rejects.toMatchObject({ code: 'pyodide_unavailable' });

        await vi.advanceTimersByTimeAsync(30000);
        await rejection;

        expect(spawned[0].terminated).toBe(true);
    });

    it('surfaces a worker crash as an unavailable runtime', async () => {
        useFakeWorker();

        const pending = runner.runPython('print(1)', options);
        const rejection = expect(pending).rejects.toMatchObject({ code: 'pyodide_unavailable' });

        spawned[0].onerror({ message: 'boom' });

        await rejection;
        expect(spawned[0].terminated).toBe(true);
    });
});

describe('preloadPyodide', () => {
    it('warms the shared worker before the learner presses Run', async () => {
        useFakeWorker();

        const pending = runner.preloadPyodide(options);
        const worker = spawned[0];

        expect(worker.lastMessage).toEqual({
            warm: true,
            indexUrl: options.indexUrl,
            maxOutputChars: options.maxOutputChars,
        });
        expect(runner.isPyodideReady()).toBe(false);

        worker.emit({ phase: 'ready' });

        await expect(pending).resolves.toBe(true);
        expect(runner.isPyodideReady()).toBe(true);

        await expect(runner.preloadPyodide(options)).resolves.toBe(true);
        expect(spawned).toHaveLength(1);
    });

    it('reuses the warmed worker for the first real run', async () => {
        useFakeWorker();

        const preload = runner.preloadPyodide(options);
        const worker = spawned[0];
        worker.emit({ phase: 'ready' });
        await preload;

        const pending = runner.runPython('print(1)', options);

        expect(spawned).toHaveLength(1);
        expect(worker.lastMessage).toMatchObject({ source: 'print(1)' });

        worker.emit({ runId: worker.lastMessage.runId, phase: 'ready' });
        worker.emit({
            runId: worker.lastMessage.runId,
            status: 'accepted',
            stdout: '1\n',
            stderr: null,
            execution_time: 1,
        });

        await expect(pending).resolves.toMatchObject({ stdout: '1\n' });
        expect(spawned).toHaveLength(1);
    });

    it('answers false when the browser has no worker support', async () => {
        await expect(runner.preloadPyodide(options)).resolves.toBe(false);
        expect(runner.isPyodideReady()).toBe(false);
        expect(spawned).toHaveLength(0);
    });
});

describe('worker origin', () => {
    it('starts the worker from embedded source so dev stays same-origin', () => {
        useFakeWorker();

        /** @type {Blob[]} */
        const blobs = [];
        const originalCreateObjectURL = URL.createObjectURL;

        URL.createObjectURL = (/** @type {Blob} */ blob) => {
            blobs.push(blob);

            return 'blob:questline-worker';
        };

        try {
            runner.preloadPyodide(options);

            expect(spawned).toHaveLength(1);
            expect(spawned[0].spawnUrl).toBe('blob:questline-worker');
            expect(spawned[0].spawnOptions).toEqual({ type: 'module' });
            expect(blobs).toHaveLength(1);
            expect(blobs[0].size).toBeGreaterThan(1000);
        } finally {
            URL.createObjectURL = originalCreateObjectURL;
        }
    });
});

describe('module worker', () => {
    it('spawns the bundled worker as a module worker so Pyodide will start', () => {
        vi.stubEnv('DEV', false);
        useFakeWorker();

        runner.preloadPyodide(options);

        expect(spawned).toHaveLength(1);
        expect(String(spawned[0].spawnUrl)).toContain('pyodideWorker.js');
        expect(spawned[0].spawnOptions).toEqual({ type: 'module' });

        vi.unstubAllEnvs();
    });
});
