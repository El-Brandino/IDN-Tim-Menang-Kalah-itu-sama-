/**
 * Language keys align with backend course/challenge identifiers and
 * config/judge0.php language keys. Judge0 numeric IDs stay backend-owned.
 */
export const LANGUAGE_CONFIG = Object.freeze({
    python: Object.freeze({
        name: 'Python',
        runtime: 'Python 3',
        filename: 'solution.py',
        monacoId: 'python',
    }),
    javascript: Object.freeze({
        name: 'JavaScript',
        runtime: 'JavaScript (Node.js)',
        filename: 'solution.js',
        monacoId: 'javascript',
    }),
    'html-css': Object.freeze({
        name: 'HTML & CSS',
        runtime: 'HTML & CSS',
        filename: 'solution.html',
        monacoId: 'html',
    }),
});

export const DEFAULT_LANGUAGE = 'python';

/**
 * Resolve display and editor metadata for a language key.
 *
 * @param {string | null | undefined} language
 * @returns {{ name: string, runtime: string, filename: string, monacoId: string }}
 */
export function getLanguageConfig(language) {
    if (typeof language === 'string' && LANGUAGE_CONFIG[language]) {
        return LANGUAGE_CONFIG[language];
    }

    if (!language) {
        return { name: 'Code', runtime: 'Code', filename: 'solution.txt', monacoId: 'plaintext' };
    }

    const name = String(language)
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

    return { name, runtime: name, filename: 'solution.txt', monacoId: String(language) };
}

/** @returns {string[]} */
export function getSupportedLanguages() {
    return Object.keys(LANGUAGE_CONFIG);
}
