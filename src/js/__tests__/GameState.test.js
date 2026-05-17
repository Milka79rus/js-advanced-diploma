import GameState from '../GameState';

describe('GameState', () => {
  test('should correctly create an instance', () => {
    const state = new GameState();
    state.score = 100;
    expect(state.score).toBe(100);
  });

  test('from method should not crash', () => {
    const state = GameState.from({ score: 50 });
    expect(state).toBeDefined();
  });
});