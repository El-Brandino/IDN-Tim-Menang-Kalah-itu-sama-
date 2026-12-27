import React, { useEffect, useMemo, useState } from 'react';
import CourseCard from '../components/CourseCard.jsx';
import Icon from '../components/Icon.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { apiRequest } from '../api.js';

function titleCase(value = '') {
    return value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function CourseCatalog() {
    const [search, setSearch] = useState('');
    const [difficulty, setDifficulty] = useState('all');
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isMounted = true;
        setError('');

        apiRequest('/api/courses')
            .then((response) => {
                if (isMounted) {
                    setCourses(response.data ?? []);
                }
            })
            .catch((requestError) => {
                if (isMounted) {
                    setError(requestError.message);
                }
            })
            .finally(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [retry]);

    const difficulties = useMemo(
        () => [...new Set(courses.map((course) => course.difficulty).filter(Boolean))].sort(),
        [courses],
    );

    const visibleCourses = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        return courses.filter((course) => {
            const matchesSearch =
                !normalizedSearch ||
                `${course.title} ${course.description} ${course.language} ${course.difficulty}`
                    .toLowerCase()
                    .includes(normalizedSearch);
            const matchesDifficulty = difficulty === 'all' || course.difficulty === difficulty;

            return matchesSearch && matchesDifficulty;
        });
    }, [courses, difficulty, search]);

    const hasActiveFilters = search.trim() !== '' || difficulty !== 'all';

    function clearFilters() {
        setSearch('');
        setDifficulty('all');
    }

    function retryLoad() {
        setIsLoading(true);
        setError('');
        setRetry((value) => value + 1);
    }

    return (
        <div className="page-container">
            <PageHeader
                description="Start with the language that interests you. Each course is designed to make the next idea easier to understand."
                eyebrow="Explore Courses"
                title="Choose what to learn."
            />

            <div className="catalog-toolbar card">
                <label className="search-field">
                    <span className="sr-only">Search courses</span>
                    <Icon name="search" />
                    <input
                        className="search-input"
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search courses, languages, or difficulty"
                        type="search"
                        value={search}
                    />
                </label>

                {difficulties.length > 0 && (
                    <div aria-label="Filter by difficulty" className="filter-chips" role="group">
                        <button
                            aria-pressed={difficulty === 'all'}
                            className={`filter-chip${difficulty === 'all' ? ' is-active' : ''}`}
                            onClick={() => setDifficulty('all')}
                            type="button"
                        >
                            All levels
                        </button>
                        {difficulties.map((level) => (
                            <button
                                aria-pressed={difficulty === level}
                                className={`filter-chip${difficulty === level ? ' is-active' : ''}`}
                                key={level}
                                onClick={() => setDifficulty(level)}
                                type="button"
                            >
                                {titleCase(level)}
                            </button>
                        ))}
                    </div>
                )}

                <span aria-live="polite" className="results-count">
                    {isLoading
                        ? 'Loading courses…'
                        : `${visibleCourses.length} ${visibleCourses.length === 1 ? 'course' : 'courses'}`}
                </span>
            </div>

            {isLoading ? (
                <LoadingState message="Loading course catalog…" />
            ) : error ? (
                <ErrorState
                    message={error}
                    onRetry={retryLoad}
                    title="Course catalog unavailable"
                />
            ) : visibleCourses.length > 0 ? (
                <div className="course-grid">
                    {visibleCourses.map((course, index) => (
                        <CourseCard course={course} index={index} key={course.id} />
                    ))}
                </div>
            ) : courses.length === 0 ? (
                <EmptyState
                    description="Published courses will appear here as soon as they are available."
                    icon="book"
                    title="No courses are available yet"
                />
            ) : (
                <EmptyState
                    action={
                        <Button onClick={clearFilters} variant="secondary">
                            Clear filters
                        </Button>
                    }
                    description={
                        hasActiveFilters
                            ? `No courses match the current search or difficulty filter${search.trim() ? ` for “${search.trim()}”` : ''}.`
                            : 'No courses match the current filters.'
                    }
                    icon="search"
                    title="No matching courses"
                />
            )}

            <p className="catalog-footnote">
                Course availability, lesson counts, and progress are loaded from your learning catalog. Coding
                quests appear once their content and execution service are ready.
            </p>
        </div>
    );
}
