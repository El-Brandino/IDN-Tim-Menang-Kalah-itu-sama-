import React from 'react';
import { Link } from 'react-router-dom';
import Badge from './ui/Badge.jsx';
import Icon from './Icon.jsx';
import ProgressBar from './ui/ProgressBar.jsx';

function titleCase(value = '') {
    return value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function courseImage(course) {
    if (course.thumbnail) {
        return course.thumbnail;
    }

    if (course.slug) {
        return `/images/courses/${course.slug}.png`;
    }

    return null;
}

export default function CourseCard({ course, headingLevel = 2, index = null }) {
    const Heading = headingLevel === 3 ? 'h3' : 'h2';
    const hasProgress = course.progress_percentage !== null && course.progress_percentage !== undefined;
    const completed = Number(course.progress_percentage) === 100;
    const image = courseImage(course);

    return (
        <Link className="course-card card card-interactive" to={`/courses/${course.id}`}>
            <div className="course-card-banner">
                {image && (
                    <img
                        alt=""
                        aria-hidden="true"
                        onError={(event) => {
                            event.currentTarget.style.display = 'none';
                        }}
                        src={image}
                    />
                )}
            </div>

            <div className="course-card-body">
                <p className="type-mono-label">{index === null ? 'COURSE' : `COURSE ${index + 1}`}</p>
                <Heading className="course-card-title">{course.title}</Heading>
                <p className="course-card-description">{course.description}</p>
            </div>

            <div className="course-card-badges">
                <Badge variant="neutral">{titleCase(course.difficulty)}</Badge>
                <Badge variant="outline">
                    {course.lessons_count} {course.lessons_count === 1 ? 'lesson' : 'lessons'}
                </Badge>
            </div>

            {hasProgress && (
                <ProgressBar
                    className="course-card-progress"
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
