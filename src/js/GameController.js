import themes from './themes';
import { generateTeam } from './generators';
import PositionedCharacter from './PositionedCharacter';
import { formatCharacterStats } from './utils';
import GameState from './GameState';
import GamePlay from './GamePlay';

import Bowman from './characters/Bowman';
import Swordsman from './characters/Swordsman';
import Magician from './characters/Magician';
import Vampire from './characters/Vampire';
import Undead from './characters/Undead';
import Daemon from './characters/Daemon';

const themesOrder = [themes.prairie, themes.desert, themes.arctic, themes.mountain];

export default class GameController {
  constructor(gamePlay, stateService) {
    this.gamePlay = gamePlay;
    this.stateService = stateService;
    this.userTeam = [];
    this.enemyTeam = [];
    this.positionedCharacters = [];
    this.gamePlay.addNewGameListener(this.onNewGameClick.bind(this));
    this.gamePlay.addSaveGameListener(this.onSaveGameClick.bind(this));
    this.gamePlay.addLoadGameListener(this.onLoadGameClick.bind(this));

    this.gamePlay.addCellEnterListener(this.onCellEnter.bind(this));
    this.gamePlay.addCellLeaveListener(this.onCellLeave.bind(this));
    this.gamePlay.addCellClickListener(this.onCellClick.bind(this));

    // Инициализируем состояние игры
    this.gameState = new GameState();
    // Храним индекс выделенного персонажа
    this.selectedCharacterIndex = null;
  }

  init() {
    this.gameState.level = 1
    this.gamePlay.drawUi(themes.prairie);

    const userClasses = [Bowman, Swordsman, Magician];
    const enemyClasses = [Vampire, Undead, Daemon];

    const userTeam = generateTeam(userClasses, 1, 2);
    const enemyTeam = generateTeam(enemyClasses, 1, 2);


    this.userTeam = userTeam.characters ? userTeam.characters : userTeam;
    this.enemyTeam = enemyTeam.characters ? enemyTeam.characters : enemyTeam;

    this.positionedCharacters = this.getStartingPositions();

    if (this.positionedCharacters.length > 0) {
      this.gamePlay.redrawPositions(this.positionedCharacters);
    } else {
      console.error('Массив позиций пуст! Проверь userTeam и enemyTeam');
    }
  }

  getStartingPositions() {
    const size = this.gamePlay.boardSize;
    const userCells = [];
    const enemyCells = [];

    // Определяем доступные клетки (1-2 и 7-8 столбцы)
    for (let i = 0; i < size * size; i++) {
      const col = i % size;
      if (col === 0 || col === 1) userCells.push(i);
      if (col === size - 2 || col === size - 1) enemyCells.push(i);
    }

    const positions = [];

    // Расставляем игрока
    this.userTeam.forEach((char) => {
      const randomIdx = Math.floor(Math.random() * userCells.length);
      const cell = userCells.splice(randomIdx, 1)[0];
      positions.push(new PositionedCharacter(char, cell));
    });

    // Расставляем врага
    this.enemyTeam.forEach((char) => {
      const randomIdx = Math.floor(Math.random() * enemyCells.length);
      const cell = enemyCells.splice(randomIdx, 1)[0];
      positions.push(new PositionedCharacter(char, cell));
    });

    return positions;
  }

  // --- Методы для определения дальности ---
  getMoveRange(type) {
    const ranges = { swordsman: 4, bowman: 2, magician: 1, undead: 4, vampire: 2, daemon: 1 };
    return ranges[type] || 0;
  }

  getAttackRange(type) {
    const ranges = { swordsman: 1, bowman: 2, magician: 4, undead: 1, vampire: 2, daemon: 4 };
    return ranges[type] || 0;
  }

  // --- Математика перемещения (вертикаль, горизонталь, диагональ) ---
  canMove(from, to, range) {
    const size = this.gamePlay.boardSize;
    const x1 = from % size;
    const y1 = Math.floor(from / size);
    const x2 = to % size;
    const y2 = Math.floor(to / size);

    const dx = Math.abs(x1 - x2);
    const dy = Math.abs(y1 - y2);

    if (dx === 0 && dy === 0) return false; // нельзя стоять на месте
    return (dx === 0 || dy === 0 || dx === dy) && dx <= range && dy <= range;
  }

  // --- Математика атаки (в пределах квадрата) ---
  canAttack(from, to, range) {
    const size = this.gamePlay.boardSize;
    const x1 = from % size;
    const y1 = Math.floor(from / size);
    const x2 = to % size;
    const y2 = Math.floor(to / size);

    const dx = Math.abs(x1 - x2);
    const dy = Math.abs(y1 - y2);

    return dx <= range && dy <= range;
  }

  async onCellClick(index) {
    if (this.gameState.isGameOver || this.gameState.turn !== 'player') return;

    const characterPos = this.positionedCharacters.find((p) => p.position === index);

    // 1. КЛИК ПО ПЕРСОНАЖУ
    if (characterPos) {
      const isPlayer = ['bowman', 'swordsman', 'magician'].includes(characterPos.character.type);

      // А. Клик по своему (Выбор или смена выбора)
      if (isPlayer) {
        this.clearSubHighlight(); // Очищаем старую сетку
        this.selectedCharacterIndex = index;
        this.gamePlay.selectCell(index); // Желтая рамка

        // Рисуем сетку ходов
        const moveRange = this.getMoveRange(characterPos.character.type);
        for (let i = 0; i < this.gamePlay.boardSize ** 2; i++) {
          if (this.canMove(index, i, moveRange)) {
            const isOccupied = this.positionedCharacters.some(p => p.position === i);
            if (!isOccupied) {
              this.gamePlay.selectCell(i, 'green');
            }
          }
        }
        return;
      }

      // Б. Клик по врагу (Атака)
      if (this.selectedCharacterIndex !== null) {
        const attackerPosChar = this.positionedCharacters.find(p => p.position === this.selectedCharacterIndex);
        const attacker = attackerPosChar.character;
        const target = characterPos.character;

        if (this.canAttack(this.selectedCharacterIndex, index, this.getAttackRange(attacker.type))) {
          this.gameState.turn = 'computer'; // Сразу блокируем клики

          // Округляем урон до целого числа
          const damage = Math.round(Math.max(attacker.attack - target.defence, attacker.attack * 0.1));
          await this.gamePlay.showDamage(index, damage);
          target.health -= damage;

          // ОЧИСТКА: Снимаем выделение и сетку, пока индекс еще есть
          this.gamePlay.deselectCell(this.selectedCharacterIndex);
          this.clearSubHighlight();
          this.selectedCharacterIndex = null;

          // Проверка смерти врага
          if (target.health <= 0) {
            this.positionedCharacters = this.positionedCharacters.filter(p => p.position !== index);
            if (this.checkVictory()) {
              this.levelUpAllAndNext();
              return;
            }
          }

          this.gamePlay.redrawPositions(this.positionedCharacters);
          await this.enemyTurn();
          return;
        } else {
          GamePlay.showError('Враг слишком далеко для атаки!');
          return;
        }
      }

      // Если кликнули по врагу, но свой не выбран
      GamePlay.showError('Выберите своего персонажа!');
    }

    // 2. КЛИК ПО ПУСТОЙ КЛЕТКЕ (Перемещение)
    else if (this.selectedCharacterIndex !== null) {
      const selectedPosChar = this.positionedCharacters.find(p => p.position === this.selectedCharacterIndex);

      if (this.canMove(this.selectedCharacterIndex, index, this.getMoveRange(selectedPosChar.character.type))) {
        this.gameState.turn = 'computer';

        // 1. Двигаем
        selectedPosChar.position = index;

        // 2. Очищаем всё
        this.gamePlay.deselectCell(this.selectedCharacterIndex);
        this.clearSubHighlight();
        this.selectedCharacterIndex = null;

        // 3. Обновляем и передаем ход
        this.gamePlay.redrawPositions(this.positionedCharacters);
        await this.enemyTurn();
      } else {
        GamePlay.showError('Недопустимый ход!');
      }
    }
  }
  clearSubHighlight() {
    for (let i = 0; i < this.gamePlay.boardSize ** 2; i++) {
      // Полностью очищаем поле от всех выделений (желтых, зеленых, красных)
      this.gamePlay.deselectCell(i);
    }
  }

  checkVictory() {
    const enemies = this.positionedCharacters.filter(p =>
      ['vampire', 'undead', 'daemon'].includes(p.character.type)
    );
    return enemies.length === 0;
  }

  checkLoss() {
    const players = this.positionedCharacters.filter(p =>
      ['bowman', 'swordsman', 'magician'].includes(p.character.type)
    );
    return players.length === 0;
  }

  onSaveGameClick() {
    this.gameState.positionedCharacters = this.positionedCharacters;
    this.stateService.save(this.gameState);
    GamePlay.showMessage('Игра сохранена!');
  }

  onLoadGameClick() {
    try {
      const loadedData = this.stateService.load();
      if (!loadedData) {
        throw new Error('No data');
      }

      if (this.selectedCharacterIndex !== null) {
        this.gamePlay.deselectCell(this.selectedCharacterIndex);
      }
      // обнуляем индекс, чтобы старый выбор не сломал логику
      this.selectedCharacterIndex = null;

      const state = GameState.from(loadedData);
      this.gameState = state;

      // Карта типов для восстановления классов
      const mapping = {
        bowman: Bowman, swordsman: Swordsman, magician: Magician,
        vampire: Vampire, undead: Undead, daemon: Daemon
      };

      // Оживляем персонажей
      this.positionedCharacters = state.positionedCharacters.map(p => {
        const CharClass = mapping[p.character.type];
        const character = new CharClass(p.character.level);
        // Восстанавливаем текущие статы 
        character.health = p.character.health;
        character.attack = p.character.attack;
        character.defence = p.character.defence;

        return new PositionedCharacter(character, p.position);
      });

      // Отрисовываем загруженное состояние
      this.gamePlay.drawUi(themesOrder[(this.gameState.level - 1) % themesOrder.length]);
      this.gamePlay.redrawPositions(this.positionedCharacters);
      GamePlay.showMessage('Игра загружена успешно!');

    } catch (e) {
      GamePlay.showError('Не удалось загрузить игру!');
      console.error(e);
    }
  }


  onCellEnter(index) {
    if (this.gameState.isGameOver) return;
    if (this.gameState.turn !== 'player') {
      this.gamePlay.setCursor('not-allowed');
      return;
    }
    const characterPos = this.positionedCharacters.find((p) => p.position === index);

    // 1. Подсказка
    if (characterPos) {
      const { character } = characterPos;
      const message = formatCharacterStats(character.level, character.attack, character.defence, character.health);
      this.gamePlay.showCellTooltip(message, index);
    }

    // 3. Логика, если персонаж уже ВЫБРАН 
    if (this.selectedCharacterIndex !== null) {
      const selectedPosChar = this.positionedCharacters.find(p => p.position === this.selectedCharacterIndex);
      const selectedChar = selectedPosChar.character;

      const moveRange = this.getMoveRange(selectedChar.type);
      const attackRange = this.getAttackRange(selectedChar.type);

      const isPlayer = characterPos && ['bowman', 'swordsman', 'magician'].includes(characterPos.character.type);

      // Сценарий А: Навели на другого своего персонажа
      if (isPlayer) {
        this.gamePlay.setCursor('pointer');
      }
      // Сценарий Б: Навели на пустую клетку в радиусе хода
      else if (!characterPos && this.canMove(this.selectedCharacterIndex, index, moveRange)) {
        this.gamePlay.setCursor('pointer');

      }
      // Сценарий В: Навели на врага в радиусе атаки
      else if (characterPos && !isPlayer && this.canAttack(this.selectedCharacterIndex, index, attackRange)) {
        this.gamePlay.setCursor('crosshair');
        this.gamePlay.selectCell(index, 'red');

      }
      // Сценарий Г: Недопустимое действие
      else {
        if (index !== this.selectedCharacterIndex) {
          this.gamePlay.setCursor('not-allowed');
        }
      }
    }
    // 4. Если никто не выбран, но навели на своего
    else if (characterPos && ['bowman', 'swordsman', 'magician'].includes(characterPos.character.type)) {
      this.gamePlay.setCursor('pointer');
    }
  }

  onCellLeave(index) {
    if (this.gameState.isGameOver) return;
    this.gamePlay.hideCellTooltip(index);
    this.gamePlay.setCursor('auto');

    // Если никто не выбран — стираем всё 
    // Если КТО-ТО ВЫБРАН — ничего не стираем, чтобы не портить сетку ходов
    if (this.selectedCharacterIndex === null) {
      this.gamePlay.deselectCell(index);
    }
  }
  async enemyTurn() {
    if (this.gameState.turn !== 'computer' || this.gameState.isGameOver) return;
    await new Promise(resolve => setTimeout(resolve, 600)); 

    const userChars = this.positionedCharacters.filter(p =>
      ['bowman', 'swordsman', 'magician'].includes(p.character.type));
    const enemyChars = this.positionedCharacters.filter(p =>
      ['vampire', 'undead', 'daemon'].includes(p.character.type));

    if (enemyChars.length === 0 || userChars.length === 0) return;

    let bestAction = null;

    // ЭТАП 1: Ищем лучшую атаку
    for (const enemy of enemyChars) {
      const range = this.getAttackRange(enemy.character.type);
      for (const user of userChars) {
        if (this.canAttack(enemy.position, user.position, range)) {

          const damage = Math.round(Math.max(enemy.character.attack - user.character.defence, enemy.character.attack * 0.1));

          let weight = damage; // Вес действия
          if (user.character.health <= damage) weight += 1000; // Огромный приоритет на добивание

          if (!bestAction || weight > bestAction.weight) {
            bestAction = { type: 'attack', actor: enemy, target: user, damage, weight };
          }
        }
      }
    }

    // ЭТАП 2: Если атаковать нельзя, ищем лучший ход
    if (!bestAction) {
      // Выбираем самого слабого  героя как цель
      const targetUser = userChars.sort((a, b) => a.character.health - b.character.health)[0];
      // Выбираем своего самого сильного бойца для сближения
      const activeEnemy = enemyChars.sort((a, b) => b.character.attack - a.character.attack)[0];

      const newPos = this.getBestMove(activeEnemy.position, targetUser.position, activeEnemy.character.type);

      if (newPos !== activeEnemy.position) {
        bestAction = { type: 'move', actor: activeEnemy, position: newPos };
      }
    }

    // ЭТАП 3: Исполнение
    if (bestAction?.type === 'attack') {
      const { target, damage } = bestAction;
      await this.gamePlay.showDamage(target.position, damage);
      target.character.health -= damage;
      if (target.character.health <= 0) {
        this.positionedCharacters = this.positionedCharacters.filter(p => p !== target);
        if (this.checkLoss()) {
          this.gameState.isGameOver = true;
          GamePlay.showMessage('Поражение! Попробуйте снова.');
          return;
        }
      }
    } else if (bestAction?.type === 'move') {
      bestAction.actor.position = bestAction.position;
    }

    this.gamePlay.redrawPositions(this.positionedCharacters);
    this.gameState.turn = 'player';
  }

  // Вспомогательный метод для поиска лучшего хода в сторону игрока
  getBestMove(from, to, type) {
    const size = this.gamePlay.boardSize;
    const range = this.getMoveRange(type);
    const targetX = to % size;
    const targetY = Math.floor(to / size);

    let bestCell = from;
    let minDistance = Infinity;

    // Проверяем все клетки на поле
    for (let i = 0; i < size * size; i++) {
      // Клетка должна быть пустой и доступной по радиусу хода
      const isOccupied = this.positionedCharacters.some(p => p.position === i);
      if (!isOccupied && this.canMove(from, i, range)) {
        const x = i % size;
        const y = Math.floor(i / size);
        // Считаем расстояние до цели 
        const dist = Math.abs(targetX - x) + Math.abs(targetY - y);

        if (dist < minDistance) {
          minDistance = dist;
          bestCell = i;
        }
      }
    }
    return bestCell;
  }

  levelUpAllAndNext() {
    // 1. Считаем очки за пройденный уровень
    const survivors = this.positionedCharacters.filter(p =>
      ['bowman', 'swordsman', 'magician'].includes(p.character.type)
    );

    const roundScore = survivors.reduce((sum, p) => sum + p.character.health, 0);
    this.gameState.currentScore += roundScore;

    // --- ОБНОВЛЕНИЕ РЕКОРДА  ---
    const savedMaxScore = Number(localStorage.getItem('maxScore')) || 0;
    if (this.gameState.currentScore > savedMaxScore) {
      localStorage.setItem('maxScore', this.gameState.currentScore);
      this.gameState.maxScore = this.gameState.currentScore;
    }
    // --------------------------------------------------------

    // 2. Повышаем уровень выжившим
    survivors.forEach(p => p.character.levelUp());

    // 3. Увеличиваем уровень игры
    this.gameState.level += 1;

    // 4. Бесконечная смена тем
    const themeIndex = (this.gameState.level - 1) % themesOrder.length;
    const theme = themesOrder[themeIndex];
    this.gamePlay.drawUi(theme);

    // 5. Генерируем новых врагов
    const enemyClasses = [Vampire, Undead, Daemon];
    const newEnemiesData = generateTeam(enemyClasses, this.gameState.level, survivors.length);
    const enemyTeam = newEnemiesData.characters ? newEnemiesData.characters : newEnemiesData;

    // 6. Сбрасываем позиции и готовим поле
    this.resetTeamsForNextLevel(enemyTeam);

    // 7. Сброс состояния для нового раунда
    this.selectedCharacterIndex = null;
    this.gameState.turn = 'player';

    // Сообщаем игроку о прогрессе
    GamePlay.showMessage(`Уровень ${this.gameState.level}! Текущий счет: ${this.gameState.currentScore}. Рекорд: ${this.gameState.maxScore || savedMaxScore}`);
  }


  resetTeamsForNextLevel(newEnemies) {
    // Собираем выживших героев игрока
    const survivors = this.positionedCharacters.map(p => p.character);

    // Обновляем списки в контроллере
    this.userTeam = survivors;
    this.enemyTeam = newEnemies;

    // Генерируем новые случайные позиции 
    this.positionedCharacters = this.getStartingPositions();

    // Перерисовываем
    this.gamePlay.redrawPositions(this.positionedCharacters);
  }
  onNewGameClick() {
    // 1. Сохраняем рекорд из текущего состояния, чтобы он не пропал
    const globalMaxScore = this.gameState.maxScore || 0;

    // 2. Создаем абсолютно новое состояние
    this.gameState = new GameState();

    // 3. Возвращаем рекорд в новое состояние
    this.gameState.maxScore = globalMaxScore;

    // 4. Очищаем переменные контроллера 
    this.userTeam = [];
    this.enemyTeam = [];
    this.selectedCharacterIndex = null;
    this.positionedCharacters = [];


    this.init();
  }
}
