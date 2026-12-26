import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';

export default function AchievementsPage() {
    const [achievements, setAchievements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        let active = true;
        apiRequest('/api/achievements').then((response) => { if (active) setAchievements(response.data ?? []); })
            .catch((requestError) => { if (active) setError(requestError.message); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [retry]);
    return <main className="page-wrap">
        <span className="eyebrow"><span className="eyebrow-dot" /> Learning milestones</span>
        <h1 className="page-title">Achievements</h1>
        <p className="page-subtitle">Earned milestones and the goals still ahead.</p>
        {loading ? <div className="panel loading-state">Loading achievements…</div> : error ? <div className="panel error-state"><p>{error}</p><button className="button-secondary" onClick={() => { setLoading(true); setError(''); setRetry((value) => value + 1); }} type="button">Try again</button></div> : achievements.length ? <div className="achievement-grid">{achievements.map((item) => <article className={`panel achievement-card${item.earned ? '' : ' achievement-locked'}`} key={item.id}><span className="achievement-state">{item.earned ? 'Earned' : 'Locked'}</span><h2>{item.name}</h2><p>{item.description}</p><small>Goal: {item.threshold} {item.criteria.replace('_', ' ')}</small>{item.earned_at && <small>Unlocked {new Date(item.earned_at).toLocaleDateString()}</small>}</article>)}</div> : <div className="panel activity-empty">Achievements are being prepared.</div>}
    </main>;
}
