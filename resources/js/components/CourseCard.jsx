import React from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

export default function CourseCard({ course }) {
    return (
        <Link aria-label={`View ${course.title}`} className="panel course-card" to={`/courses/${course.id}`}>
            <div className="course-card-top">
                <span aria-hidden="true" className="language-mark">{course.mark}</span>
                <span className="course-status">{course.status === 'available' ? 'Available' : 'Coming soon'}</span>
            </div>
            <h2 className="course-title">{course.title}</h2>
            <p className="course-description">{course.description}</p>
            <div className="course-meta">
                <span><Icon name="spark" /> {course.difficulty}</span>
                <span><Icon name="book" /> {course.lessons_count} lessons</span>
            </div>
            {course.progress_percentage !== null && course.progress_percentage !== undefined && (
                <div className="course-progress-meta">
                    <div className="level-row"><span>Your progress</span><span>{course.progress_percentage}%</span></div>
                    <div aria-label={`${course.progress_percentage}% complete`} className="progress-track" role="progressbar" aria-valuenow={course.progress_percentage} aria-valuemin="0" aria-valuemax="100">
                        <span style={{ width: `${course.progress_percentage}%` }} />
                    </div>
                </div>
            )}
            <span className="card-link">View course details <Icon name="arrow" /></span>
        </Link>
    );
}
