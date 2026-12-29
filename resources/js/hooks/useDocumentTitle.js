import { useEffect } from 'react';

export const DEFAULT_DOCUMENT_TITLE = 'QuestLine — Learn by solving';

/**
 * @param {string | null} [title]
 * @returns {string}
 */
export function formatDocumentTitle(title) {
    if (!title) {
        return DEFAULT_DOCUMENT_TITLE;
    }

    return `${title} | QuestLine`;
}

/**
 * Keep document.title in sync with the current route/page.
 *
 * @param {string | null} [title]
 * @returns {void}
 */
export default function useDocumentTitle(title = null) {
    useEffect(() => {
        document.title = formatDocumentTitle(title);
    }, [title]);
}
