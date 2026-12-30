import React, { useState } from 'react';
import Badge from './ui/Badge.jsx';
import Icon from './Icon.jsx';
import LessonItem from './LessonItem.jsx';

function statusLabel(status = 'available') {
    return status.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusVariant(status = 'available') {
    if (status === 'completed') {
        return 'success';
    }

    if (status === 'in_progress' || status === 'active') {
        return 'primary';
    }

    return 'neutral';
}

export default function ChapterAccordion({ chapter, defaultOpen = true }) {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const lessons = chapter.lessons ?? [];
    const panelId = `chapter-panel-${chapter.id}`;
    const total = chapter.lessons_total ?? lessons.length;
    const completed = chapter.lessons_completed ?? 0;

    return (
        <section className={`chapter-accordion${isOpen ? ' is-open' : ''}`}>
            <h2 className="chapter-heading">
                <button
                    aria-controls={panelId}
                    aria-expanded={isOpen}
                    className="chapter-trigger"
                    onClick={() => setIsOpen((open) => !open)}
                    type="button"
                >
                    <span aria-hidden="true" className="chapter-index">
                        {String(chapter.order_number).padStart(2, '0')}
                    </span>
                    <span className="chapter-trigger-copy">
                        <span className="chapter-title">{chapter.title}</span>
                        {chapter.description && <span className="chapter-description">{chapter.description}</span>}
                    </span>
                    <span className="chapter-trigger-meta">
                        <Badge variant={statusVariant(chapter.status)}>{statusLabel(chapter.status)}</Badge>
                        <span className="chapter-count">
                            {completed}/{total}
                        </span>
                        <Icon className="chapter-chevron" name="chevron-down" />
                    </span>
                </button>
            </h2>

            {isOpen && (
                <div className="chapter-panel" id={panelId}>
                    {lessons.length > 0 ? (
                        <ol className="lesson-list">
                            {lessons.map((lesson, index) => (
                                <LessonItem key={lesson.id} lesson={lesson} number={index + 1} />
                            ))}
                        </ol>
                    ) : (
                        <p className="chapter-empty">Lessons for this chapter are being prepared.</p>
                    )}
                </div>
            )}
        </section>
    );
}
