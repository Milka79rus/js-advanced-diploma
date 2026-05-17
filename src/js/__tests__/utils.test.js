import { calcTileType, calcHealthLevel, formatCharacterStats } from '../utils';

describe('utils logic full coverage', () => {
    const boardSize = 8;

    test('calcTileType should cover all cases', () => {
        expect(calcTileType(0, boardSize)).toBe('top-left');
        expect(calcTileType(7, boardSize)).toBe('top-right');
        expect(calcTileType(56, boardSize)).toBe('bottom-left');
        expect(calcTileType(63, boardSize)).toBe('bottom-right');
        expect(calcTileType(3, boardSize)).toBe('top');
        expect(calcTileType(60, boardSize)).toBe('bottom');
        expect(calcTileType(16, boardSize)).toBe('left');
        expect(calcTileType(23, boardSize)).toBe('right');
        expect(calcTileType(27, boardSize)).toBe('center');
    });

    test('calcHealthLevel should cover all branches', () => {
        expect(calcHealthLevel(10)).toBe('critical');
        expect(calcHealthLevel(30)).toBe('normal');
        expect(calcHealthLevel(80)).toBe('high');
    });

    test('formatCharacterStats should return string without extra spaces after icons', () => {
        const result = formatCharacterStats(1, 10, 40, 100);
        const expected = '\u{1F396}1 \u{2694}10 \u{1F6E1}40 \u{2764}100';

        expect(result).toBe(expected);
    });
});