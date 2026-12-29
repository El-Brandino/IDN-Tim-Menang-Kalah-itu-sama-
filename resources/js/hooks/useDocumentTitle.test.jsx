import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import useDocumentTitle, {
    DEFAULT_DOCUMENT_TITLE,
    formatDocumentTitle,
} from './useDocumentTitle.js';

describe('formatDocumentTitle', () => {
    it('returns the default title when no page title is given', () => {
        expect(formatDocumentTitle()).toBe(DEFAULT_DOCUMENT_TITLE);
        expect(formatDocumentTitle(null)).toBe(DEFAULT_DOCUMENT_TITLE);
        expect(formatDocumentTitle('')).toBe(DEFAULT_DOCUMENT_TITLE);
    });

    it('formats page titles with the QuestLine suffix', () => {
        expect(formatDocumentTitle('Dashboard')).toBe('Dashboard | QuestLine');
    });
});

describe('useDocumentTitle', () => {
    it('sets the default title', () => {
        document.title = 'Stale title';

        renderHook(() => useDocumentTitle());

        expect(document.title).toBe('QuestLine — Learn by solving');
    });

    it('sets and updates the document title', () => {
        const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
            initialProps: { title: 'Dashboard' },
        });

        expect(document.title).toBe('Dashboard | QuestLine');

        rerender({ title: 'Profile' });

        expect(document.title).toBe('Profile | QuestLine');
    });
});
