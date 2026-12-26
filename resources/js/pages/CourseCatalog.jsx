import React, { useEffect, useMemo, useState } from 'react';
import CourseCard from '../components/CourseCard.jsx';
import Icon from '../components/Icon.jsx';
import { apiRequest } from '../api.js';

export default function CourseCatalog() {
    const [search, setSearch] = useState('');
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let isMounted = true;

        apiRequest('/api/courses')
            .then((response) => {
                if (isMounted) {
                    setCourses(response.data ?? []);
                    setError('');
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

    const visibleCourses = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        if (!normalizedSearch) {
            return courses;
        }

        return courses.filter((course) => `${course.title} ${course.description} ${course.language}`.toLowerCase().includes(normalizedSearch));
    }, [courses, search]);

    return (
        <main className="page-wrap">
            <span className="eyebrow"><span className="eyebrow-dot" /> Course catalog</span>
            <h1 className="page-title">Choose what to learn.</h1>
            <p className="page-subtitle">Start with the language that interests you. Each course is designed to make the next idea easier to understand.</p>

            <div className="catalog-toolbar">
                <label className="search-wrap">
                    <Icon name="search" />
                    <input
                        aria-label="Search courses"
                        className="search-input"
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search courses or languages"
                        type="search"
                        value={search}
                    />
                </label>
                <span aria-live="polite" className="results-count">{isLoading ? 'Loading courses…' : `${visibleCourses.length} ${visibleCourses.length === 1 ? 'course' : 'courses'}`}</span>
            </div>

            {isLoading ? (
                <div aria-live="polite" className="panel loading-state">Loading course catalog…</div>
            ) : error ? (
                <div aria-live="polite" className="panel error-state">
                    <p>{error}</p>
                    <button className="button-secondary" onClick={() => { setIsLoading(true); setRetry((value) => value + 1); }} type="button">Try again</button>
                </div>
            ) : (
                <div className="course-grid">
                    {visibleCourses.length > 0 ? visibleCourses.map((course) => <CourseCard course={course} key={course.id} />) : (
                        <div className="panel empty-results">{courses.length === 0 ? 'No courses are available yet.' : `No courses match “${search}”. Try a language name like Python or JavaScript.`}</div>
                    )}
                </div>
            )}

            <p className="catalog-footnote">Course availability and lesson counts come from your learning catalog. Coding quests will open as their content is ready.</p>
        </main>
    );
}
