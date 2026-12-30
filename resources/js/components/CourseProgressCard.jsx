import React from 'react';
import { Link } from 'react-router-dom';
import ProgressRing from './ui/ProgressRing.jsx';

function courseImage(course) {
    if (course?.thumbnail) {
        return course.thumbnail;
    }

    if (course?.slug) {
        return `/images/courses/${course.slug}.png`;
    }

    return null;
}

export default function CourseProgressCard({
    course = null,
    eyebrow = 'COURSE',
    progress = 0,
    status = '',
    to = null,
}) {
    const percentage = Math.max(0, Math.min(100, Number(progress) || 0));
    const completed = status === 'completed' || percentage === 100;
    const image = courseImage(course);

    return (
        <Link
            className={`course-progress-card card card-interactive${completed ? ' is-complete' : ''}`}
            to={to ?? `/courses/${course?.id}`}
        >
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

            <div className="course-progress-card-body">
                <p className="type-mono-label">{eyebrow}</p>
                <h3 className="course-card-title">{course?.title ?? 'Course'}</h3>

                <div className="course-progress-card-meta">
                    <ProgressRing
                        label={`${course?.title ?? 'Course'} progress: ${percentage}%`}
                        size={34}
                        stroke={4}
                        tone={completed ? 'success' : 'primary'}
                        value={percentage}
                    >
                        {Math.round(percentage)}
                    </ProgressRing>
                    <span className="course-progress-card-value">{percentage}% Complete</span>
                </div>
            </div>
        </Link>
    );
}
