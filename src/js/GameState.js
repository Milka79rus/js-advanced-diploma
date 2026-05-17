export default class GameState {
  constructor() {
    this.turn = 'player';
    this.level = 1;
    this.positionedCharacters = []; // Здесь будут храниться данные персонажей и их позиции
    this.currentScore = 0;
    this.maxScore = 0;
    this.isGameOver = false;
  }

  static from(object) {
    if (!object) return new GameState();

    const state = new GameState();
    state.turn = object.turn;
    state.level = object.level;
    state.currentScore = object.currentScore;
    state.maxScore = object.maxScore;
    state.isGameOver = object.isGameOver;
    state.positionedCharacters = object.positionedCharacters || [];
    return state;
  }
}