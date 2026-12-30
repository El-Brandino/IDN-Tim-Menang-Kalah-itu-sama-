import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import WorldView from './WorldView.jsx';

const world = {
    mode: 'grid',
    width: 4,
    height: 3,
    start: [0, 0],
    facing: 0,
    walls: [
        [1, 1],
        [2, 1],
    ],
    goal: [3, 2],
    require_no_bumps: true,
};

function cellAt(x, y) {
    return document.querySelectorAll('.world-cell')[y * 4 + x];
}

function character() {
    return /** @type {HTMLElement} */ (document.querySelector('.world-character'));
}

describe('WorldView', () => {
    it('draws the board from the world config', () => {
        render(<WorldView world={world} />);

        expect(screen.getByRole('img', { name: 'World: 4 by 3 cells' })).toBeInTheDocument();
        expect(document.querySelectorAll('.world-cell')).toHaveLength(12);
        expect(document.querySelectorAll('.world-cell.is-wall')).toHaveLength(2);
        expect(cellAt(1, 1)).toHaveClass('is-wall');
        expect(cellAt(3, 2)).toHaveClass('is-goal');
    });

    it('rests the character on the start cell before a run', () => {
        render(<WorldView world={world} />);

        expect(character().style.left).toBe('0%');
        expect(character().style.top).toBe('0%');
        expect(character()).not.toHaveClass('is-bumping');
    });

    it('replays the trace one step at a time', async () => {
        render(<WorldView trace={[{ t: 'move', x: 1, y: 0 }, { t: 'turn', facing: 1 }]} world={world} />);

        await waitFor(() => expect(character().style.left).toBe('25%'));
        await waitFor(() => expect(character().style.getPropertyValue('--world-facing')).toBe('90deg'));
        expect(character()).not.toHaveClass('is-bumping');
    });

    it('flags a bump without moving the character', () => {
        vi.useFakeTimers();

        try {
            render(<WorldView trace={[{ t: 'bump', x: 1, y: 1 }]} world={world} />);

            act(() => {
                vi.advanceTimersByTime(200);
            });

            expect(character()).toHaveClass('is-bumping');
            expect(character().style.left).toBe('0%');
        } finally {
            vi.useRealTimers();
        }
    });

    it('marks the character once it reaches the goal', async () => {
        render(<WorldView trace={[{ t: 'move', x: 3, y: 2 }]} world={world} />);

        await waitFor(() => expect(character()).toHaveClass('is-at-goal'));
        expect(character().style.left).toBe('75%');
        expect(character().style.top).toMatch(/^66\.6666666666666\d%$/);
    });
});
