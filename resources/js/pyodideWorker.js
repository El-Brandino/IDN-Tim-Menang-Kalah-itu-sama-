/**
 * Web Worker that owns the Pyodide runtime.
 *
 * Running learner Python off the main thread means a `while True:` loop cannot
 * freeze the page, and it lets the runner terminate a run that outlives its
 * budget. The runtime is loaded once and reused for every later run.
 */

/**
 * Worker-only globals (`postMessage`, `onmessage`). The project type-checks
 * against the DOM lib, which does not declare them.
 *
 * @type {any}
 */
const workers = self;

/** @type {Promise<Record<string, any>> | null} */
let runtimePromise = null;

/**
 * @param {string} indexUrl
 * @returns {Promise<Record<string, any>>}
 */
function loadRuntime(indexUrl) {
    if (runtimePromise === null) {
        runtimePromise = createRuntime(indexUrl).catch((error) => {
            runtimePromise = null;
            throw error;
        });
    }

    return runtimePromise;
}

/**
 * @param {string} indexUrl
 * @returns {Promise<Record<string, any>>}
 */
async function createRuntime(indexUrl) {
    const pyodideModule = await loadPyodideModule(`${indexUrl}pyodide.mjs`);

    return pyodideModule.loadPyodide({ indexURL: indexUrl });
}

/**
 * Import Pyodide's ES module entry point.
 *
 * Pyodide ships `pyodide.asm.mjs`, so it only runs in a module worker:
 * `importScripts()` does not exist there, and Pyodide's own loader throws
 * "Classic web workers are not supported" in any classic worker. The import
 * specifier is the page's configured index URL, which is only known once the
 * page posts it, so it cannot be a static import.
 *
 * @param {string} url
 * @returns {Promise<Record<string, any>>}
 */
async function loadPyodideModule(url) {
    const pyodideModule = await import(/* @vite-ignore */ url);

    if (typeof pyodideModule?.loadPyodide !== 'function') {
        throw new Error('The Python runtime downloaded but did not start.');
    }

    return pyodideModule;
}

workers.onmessage = async (event) => {
    const { runId, source, indexUrl, maxOutputChars, warm } = event.data;

    try {
        const pyodide = await loadRuntime(indexUrl);

        if (warm === true) {
            workers.postMessage({ phase: 'ready' });

            return;
        }

        let stdout = '';
        let stderr = '';

        /**
         * Pyodide's `batched` handler fires once per line and omits the
         * trailing newline, so put it back to keep print() output on its own
         * lines (and multi-line comparisons intact).
         */
        pyodide.setStdout({
            batched: (line) => {
                stdout += `${line}\n`;
            },
        });
        pyodide.setStderr({
            batched: (line) => {
                stderr += `${line}\n`;
            },
        });

        workers.postMessage({ runId, phase: 'ready' });

        const startedAt = Date.now();

        try {
            await pyodide.runPythonAsync(source, { filename: 'controller.py' });
        } catch (error) {
            workers.postMessage({
                runId,
                status: 'runtime_error',
                stdout,
                stderr: `${stderr}${error?.message ?? error}`,
                execution_time: Date.now() - startedAt,
            });

            return;
        }

        const executionTime = Date.now() - startedAt;

        if (stdout.length > maxOutputChars) {
            workers.postMessage({
                runId,
                status: 'output_limit',
                stdout: '',
                stderr: null,
                execution_time: executionTime,
            });

            return;
        }

        workers.postMessage({
            runId,
            status: 'accepted',
            stdout,
            stderr: stderr === '' ? null : stderr,
            execution_time: executionTime,
        });
    } catch (error) {
        workers.postMessage({
            runId,
            status: 'unavailable',
            error: String(error?.message ?? error),
        });
    }
};
