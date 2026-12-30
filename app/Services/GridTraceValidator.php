<?php

namespace App\Services;

/**
 * Replays a harness trace against the lesson's world and decides whether the
 * run could only have come from a program that actually solved the maze.
 *
 * The rules mirror LessonSandboxService's Python harness exactly: four
 * compass directions, walls and bounds checked before every step, turns that
 * rotate by a quarter turn, and a bump that never moves the character.
 */
class GridTraceValidator
{
    /** Longest trace the server is willing to replay. */
    public const MAX_EVENTS = 1000;

    /** Facing order used by the harness: east, south, west, north. */
    private const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

    /**
     * @param  array<string, mixed>  $config
     * @param  array<int, mixed>  $trace
     * @return array{valid: bool, success: bool, reason: ?string}
     */
    public function validate(array $config, array $trace): array
    {
        $width = (int) ($config['width'] ?? 0);
        $height = (int) ($config['height'] ?? 0);
        $goal = $this->cell($config['goal'] ?? null);
        $start = $this->cell($config['start'] ?? null);

        if ($width < 1 || $height < 1 || $goal === null || $start === null) {
            return $this->invalid();
        }

        $walls = [];
        foreach ((array) ($config['walls'] ?? []) as $wall) {
            $cell = $this->cell($wall);

            if ($cell === null) {
                return $this->invalid();
            }

            $walls[$this->key($cell[0], $cell[1])] = true;
        }

        [$x, $y] = $start;
        $facing = (int) ($config['facing'] ?? 0);

        if ($facing < 0 || $facing > 3 || isset($walls[$this->key($x, $y)]) || ! $this->inside($x, $y, $width, $height)) {
            return $this->invalid();
        }

        $bumps = 0;

        foreach ($trace as $event) {
            if (! is_array($event)) {
                return $this->invalid();
            }

            [$dx, $dy] = self::DIRECTIONS[$facing];
            $forward = [$x + $dx, $y + $dy];
            $blocked = ! $this->inside($forward[0], $forward[1], $width, $height)
                || isset($walls[$this->key($forward[0], $forward[1])]);

            switch ($event['t'] ?? null) {
                case 'move':
                    if ($blocked || ($event['x'] ?? null) !== $forward[0] || ($event['y'] ?? null) !== $forward[1]) {
                        return $this->invalid();
                    }

                    [$x, $y] = $forward;
                    break;

                case 'turn':
                    $turned = (int) ($event['facing'] ?? -1);

                    if ($turned !== ($facing + 3) % 4 && $turned !== ($facing + 1) % 4) {
                        return $this->invalid();
                    }

                    $facing = $turned;
                    break;

                case 'bump':
                    if (! $blocked || ($event['x'] ?? null) !== $x || ($event['y'] ?? null) !== $y) {
                        return $this->invalid();
                    }

                    $bumps += 1;
                    break;

                default:
                    return $this->invalid();
            }
        }

        $reached = [$x, $y] === $goal;
        $clean = ! ($config['require_no_bumps'] ?? true) || $bumps === 0;

        if ($reached && $clean) {
            return ['valid' => true, 'success' => true, 'reason' => null];
        }

        return [
            'valid' => true,
            'success' => false,
            'reason' => $reached ? 'The character bumped into a wall.' : 'The goal was not reached.',
        ];
    }

    /** @return array{valid: false, success: false, reason: string} */
    private function invalid(): array
    {
        return ['valid' => false, 'success' => false, 'reason' => 'That run could not be verified.'];
    }

    /** @return array{0: int, 1: int}|null */
    private function cell(mixed $value): ?array
    {
        if (! is_array($value) || count($value) !== 2) {
            return null;
        }

        $cell = array_values($value);

        if (! is_numeric($cell[0]) || ! is_numeric($cell[1])) {
            return null;
        }

        return [(int) $cell[0], (int) $cell[1]];
    }

    private function inside(int $x, int $y, int $width, int $height): bool
    {
        return $x >= 0 && $x < $width && $y >= 0 && $y < $height;
    }

    private function key(int $x, int $y): string
    {
        return $x.','.$y;
    }
}
