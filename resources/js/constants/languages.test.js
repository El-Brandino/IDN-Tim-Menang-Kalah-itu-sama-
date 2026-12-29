import { describe, expect, it } from 'vitest';
import {
    DEFAULT_LANGUAGE,
    LANGUAGE_CONFIG,
    getLanguageConfig,
    getSupportedLanguages,
} from './languages.js';

describe('language constants', () => {
    it('uses the backend-aligned language keys in a stable order', () => {
        expect(getSupportedLanguages()).toEqual(['python', 'javascript', 'html-css']);
        expect(DEFAULT_LANGUAGE).toBe('python');
    });

    it('resolves editor metadata without owning Judge0 numeric ids', () => {
        expect(getLanguageConfig('python')).toEqual({
            name: 'Python',
            runtime: 'Python 3',
            filename: 'solution.py',
            monacoId: 'python',
        });
        expect(getLanguageConfig('javascript')).toEqual({
            name: 'JavaScript',
            runtime: 'JavaScript (Node.js)',
            filename: 'solution.js',
            monacoId: 'javascript',
        });
        expect(getLanguageConfig('html-css')).toEqual({
            name: 'HTML & CSS',
            runtime: 'HTML & CSS',
            filename: 'solution.html',
            monacoId: 'html',
        });

        Object.values(LANGUAGE_CONFIG).forEach((config) => {
            expect(config).not.toHaveProperty('judge0Id');
            expect(config).not.toHaveProperty('languageId');
        });
    });

    it('falls back gracefully for unknown or missing languages', () => {
        expect(getLanguageConfig('c++')).toEqual({
            name: 'C++',
            runtime: 'C++',
            filename: 'solution.txt',
            monacoId: 'c++',
        });
        expect(getLanguageConfig(null)).toEqual({
            name: 'Code',
            runtime: 'Code',
            filename: 'solution.txt',
            monacoId: 'plaintext',
        });
        expect(getLanguageConfig('')).toEqual({
            name: 'Code',
            runtime: 'Code',
            filename: 'solution.txt',
            monacoId: 'plaintext',
        });
    });
});
