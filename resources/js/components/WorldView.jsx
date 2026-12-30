import React, { useEffect, useState } from 'react';

const STEP_MS = 160;
const BUMP_MS = 320;

/**
 * @typedef {object} WorldViewProps
 * @property {Record<string, any>} world
 * @property {Array<Record<string, any>> | null} [trace]
 */

/**
 * @param {Record<string, any>} world
 * @returns {{ x: number, y: number, facing: number, bumping: boolean }}
 */
function restingFrame(world) {
    const start = Array.isArray(world?.start) ? world.start : [0, 0];

    return {
        x: Number(start[0]) || 0,
        y: Number(start[1]) || 0,
        facing: Number(world?.facing) || 0,
        bumping: false,
    };
}

/**
 * Apply one harness event to the displayed frame.
 *
 * The harness emits `{t:'move',x,y}`, `{t:'turn',facing}` and `{t:'bump',x,y}`;
 * a bump leaves the character where it was.
 *
 * @param {{ x: number, y: number, facing: number, bumping: boolean }} frame
 * @param {Record<string, any>} event
 * @returns {{ x: number, y: number, facing: number, bumping: boolean }}
 */
function applyEvent(frame, event) {
    if (event?.t === 'move') {
        return { ...frame, x: Number(event.x), y: Number(event.y), bumping: false };
    }

    if (event?.t === 'turn') {
        return { ...frame, facing: Number(event.facing), bumping: false };
    }

    if (event?.t === 'bump') {
        return { ...frame, bumping: true };
    }

    return frame;
}

/**
 * The world panel: a maze drawn from the lesson's game config, with the
 * character replaying the run's trace one step at a time.
 *
 * @param {WorldViewProps} props
 * @returns {React.JSX.Element}
 */
export default function WorldView({ world, trace = null }) {
    const columns = Math.max(1, Number(world?.width) || 1);
    const rows = Math.max(1, Number(world?.height) || 1);
    const walls = new Set(
        (Array.isArray(world?.walls) ? world.walls : []).map(
            ([x, y]) => `${Number(x)},${Number(y)}`,
        ),
    );
    const goal = Array.isArray(world?.goal) ? world.goal : [];
    const goalKey = `${Number(goal[0])},${Number(goal[1])}`;
    const [frame, setFrame] = useState(() => restingFrame(world));

    useEffect(() => {
        const rest = restingFrame(world);

        setFrame(rest);

        if (!Array.isArray(trace) || trace.length === 0) {
            return undefined;
        }

        let cancelled = false;
        let bumpTimer = null;
        let next = null;
        let index = 0;
        let current = rest;

        const advance = () => {
            if (cancelled) {
                return;
            }

            current = applyEvent(current, trace[index]);
            index += 1;
            setFrame(current);

            if (current.bumping) {
                bumpTimer = setTimeout(() => {
                    if (!cancelled) {
                        setFrame((frame) => (frame.bumping ? { ...frame, bumping: false } : frame));
                    }
                }, BUMP_MS);
            }

            if (index < trace.length) {
                next = setTimeout(advance, STEP_MS);
            }
        };

        next = setTimeout(advance, STEP_MS);

        return () => {
            cancelled = true;
            clearTimeout(next);

            if (bumpTimer !== null) {
                clearTimeout(bumpTimer);
            }
        };
    }, [world, trace]);

    const cells = [];

    for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < columns; x += 1) {
            const key = `${x},${y}`;
            const isWall = walls.has(key);
            const isGoal = key === goalKey;

            cells.push(
                <div
                    aria-hidden="true"
                    className={`world-cell${isWall ? ' is-wall' : ''}${isGoal ? ' is-goal' : ''}`}
                    key={key}
                />,
            );
        }
    }

    const atGoal = `${frame.x},${frame.y}` === goalKey;

    return (
        <div
            aria-label={`World: ${columns} by ${rows} cells`}
            className="lesson-world"
            role="img"
            style={
                /** @type {React.CSSProperties} */ ({
                    '--world-cols': columns,
                    '--world-rows': rows,
                    '--world-aspect': `${columns} / ${rows}`,
                })
            }
        >
            <div className="world-board">
                {cells}
                <div
                    aria-hidden="true"
                    className={`world-character${frame.bumping ? ' is-bumping' : ''}${atGoal ? ' is-at-goal' : ''}`}
                    style={
                        /** @type {React.CSSProperties} */ ({
                            '--world-facing': `${frame.facing * 90}deg`,
                            height: `${100 / rows}%`,
                            left: `${(frame.x * 100) / columns}%`,
                            top: `${(frame.y * 100) / rows}%`,
                            width: `${100 / columns}%`,
                        })
                    }
                >
                    <span className="world-character-body">
                        <i />
                        <i />
                        <b />
                    </span>
                </div>
            </div>
        </div>
    );
}
