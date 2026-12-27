import React from 'react';
import { Link } from 'react-router-dom';
import Badge from './ui/Badge.jsx';
import Icon from './Icon.jsx';
import ProgressBar from './ui/ProgressBar.jsx';

function titleCase(value = '') {
    return value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function CourseCard({ course, headingLevel = 2 }) {
    const Heading = headingLevel === 3 ? 'h3' : 'h2';
    const status = course.status === 'available' ? 'available' : 'coming-soon';
    const hasProgress = course.progress_percentage !== null && course.progress_percentage !== undefined;
    const completed = Number(course.progress_percentage) === 100;

    return (
        <Link className="course-card card card-interactive" to={`/courses/${course.id}`}>
            <div className="course-card-top">
                <span aria-hidden="true" className="course-mark">
                    {course.mark}
                </span>
                <div className="course-card-badges">
                    {completed && <Badge variant="success">Completed</Badge>}
                    <Badge variant={status === 'available' ? 'neutral' : 'outline'}>
                        {status === 'available' ? 'Available' : 'Coming soon'}
                    </Badge>
                </div>
            </div>

            <div className="course-card-body">
                <Heading className="course-card-title">{course.title}</Heading>
                <p className="course-card-description">{course.description}</p>
            </div>

            <div className="course-card-meta">
                <span className="course-meta-item">
                    <Icon name="chart" /> {titleCase(course.difficulty)}
                </span>
                <span className="course-meta-item">
                    <Icon name="book" /> {course.lessons_count} {course.lessons_count === 1 ? 'lesson' : 'lessons'}
                </span>
                {typeof course.chapters_count === 'number' && (
                    <span className="course-meta-item">
                        <Icon name="layers" /> {course.chapters_count} {course.chapters_count === 1 ? 'chapter' : 'chapters'}
                    </span>
                )}
            </div>

            {hasProgress && (
                <ProgressBar
                    className="course-card-progress"
                    label="Your progress"
                    showValue
                    tone={completed ? 'success' : 'primary'}
                    value={course.progress_percentage}
                />
            )}

            <span className="course-card-link">
                View course details <Icon name="arrow" />
            </span>
        </Link>
    );
}
