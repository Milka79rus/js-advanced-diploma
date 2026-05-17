/**
 * @jest-environment jsdom
 */
import GameController from '../GameController';
import GamePlay from '../GamePlay';
import GameStateService from '../GameStateService';
import GameState from '../GameState';
import Bowman from '../characters/Bowman';
import Swordsman from '../characters/Swordsman';
import Magician from '../characters/Magician';
import Vampire from '../characters/Vampire';
import PositionedCharacter from '../PositionedCharacter';

jest.mock('../GamePlay');
jest.mock('../GameStateService');

// Мокаем localStorage корректно для jsdom
const localStorageMock = (() => {
    let store = {};
    return {
        getItem: jest.fn((key) => store[key] || null),
        setItem: jest.fn((key, value) => { store[key] = value.toString(); }),
        removeItem: jest.fn((key) => { delete store[key]; }),
        clear: jest.fn(() => { store = {}; }),
    };
})();

delete window.localStorage;
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('GameController Logic: move, attack and storage', () => {
    let controller;
    let gamePlay;
    let stateService;

    beforeEach(() => {
        jest.clearAllMocks();
        gamePlay = new GamePlay();
        gamePlay.boardSize = 8;
        stateService = new GameStateService();
        controller = new GameController(gamePlay, stateService);
    });

    // --- ТЕСТЫ НА МАТЕМАТИКУ (Движение и Атака) ---
    describe('Movement and Attack Math', () => {
        test('should allow valid horizontal move (range 4)', () => {
            expect(controller.canMove(0, 4, 4)).toBe(true);
        });

        test('should allow valid diagonal move', () => {
            expect(controller.canMove(0, 9, 1)).toBe(true);
        });

        test('should NOT allow move further than range', () => {
            expect(controller.canMove(0, 3, 2)).toBe(false);
        });

        test('should allow attack within square radius', () => {
            expect(controller.canAttack(9, 0, 1)).toBe(true);
        });
    });

    // --- ТЕСТЫ НА UI И ВЗАИМОДЕЙСТВИЕ ---
    describe('UI Interaction', () => {
        test('onCellEnter should show tooltip for character', () => {
            const char = new Bowman(1);
            controller.positionedCharacters = [new PositionedCharacter(char, 0)];
            controller.onCellEnter(0);
            expect(gamePlay.showCellTooltip).toHaveBeenCalled();
        });

        test('onCellLeave should reset cursor and hide tooltip', () => {
            controller.onCellLeave(0);
            expect(gamePlay.hideCellTooltip).toHaveBeenCalledWith(0);
            expect(gamePlay.setCursor).toHaveBeenCalledWith('auto');
        });

        test('should change cursor to crosshair when hovering over enemy in range', () => {
            const player = new Bowman(1);
            const enemy = new Vampire(1);
            controller.positionedCharacters = [
                new PositionedCharacter(player, 0),
                new PositionedCharacter(enemy, 1)
            ];

            controller.selectedCharacterIndex = 0; // Имитируем выбор игрока
            gamePlay.setCursor.mockClear();

            controller.onCellEnter(1);
            expect(gamePlay.setCursor).toHaveBeenCalledWith('crosshair');
        });
    });

    // --- ТЕСТЫ НА ИГРОВУЮ ЛОГИКУ (Click & Turns) ---
    describe('Gameplay Logic', () => {
        test('onCellClick should select player character', async () => {
            const char = new Bowman(1);
            controller.positionedCharacters = [new PositionedCharacter(char, 0)];

            await controller.onCellClick(0);
            expect(gamePlay.selectCell).toHaveBeenCalledWith(0);
            expect(controller.selectedCharacterIndex).toBe(0);
        });

        test('should move character to empty cell', async () => {
            const player = new Bowman(1);
            const pc = new PositionedCharacter(player, 0);
            controller.positionedCharacters = [pc];

            await controller.onCellClick(0); // Выбрали
            await controller.onCellClick(1); // Сходили

            expect(pc.position).toBe(1);
            expect(gamePlay.redrawPositions).toHaveBeenCalled();
        });

        test('checkLoss should return true when players are dead', () => {
            const enemy = new Vampire(1);
            controller.positionedCharacters = [new PositionedCharacter(enemy, 0)];
            expect(controller.checkLoss()).toBe(true);
        });

        test('checkVictory should return true when enemies are dead', () => {
            const player = new Bowman(1);
            controller.positionedCharacters = [new PositionedCharacter(player, 0)];
            expect(controller.checkVictory()).toBe(true);
        });
    });

    // --- ТЕСТЫ НА СОХРАНЕНИЕ / ЗАГРУЗКУ ---
    describe('Storage Logic', () => {
        test('should show error when load fails', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
            stateService.load.mockImplementation(() => { throw new Error('Fail'); });

            controller.onLoadGameClick();

            expect(GamePlay.showError).toHaveBeenCalledWith('Не удалось загрузить игру!');
            consoleSpy.mockRestore();
        });

        test('should restore state on successful load', () => {
            const mockData = {
                level: 1,
                turn: 'player',
                positionedCharacters: []
            };
            stateService.load.mockReturnValue(mockData);
            // Мокаем статический метод GameState.from, чтобы он не упал на пустых данных
            jest.spyOn(GameState, 'from').mockReturnValue({
                level: 1,
                positionedCharacters: []
            });

            controller.onLoadGameClick();
            expect(GamePlay.showMessage).toHaveBeenCalledWith('Игра загружена успешно!');
        });

        test('onSaveGameClick should call stateService.save', () => {
            controller.onSaveGameClick();
            expect(stateService.save).toHaveBeenCalled();
            expect(GamePlay.showMessage).toHaveBeenCalledWith('Игра сохранена!');
        });
    });

    test('onNewGameClick should reset and init game', () => {
        const spy = jest.spyOn(controller, 'init');
        controller.onNewGameClick();
        expect(spy).toHaveBeenCalled();
        expect(controller.selectedCharacterIndex).toBeNull();
        spy.mockRestore();
    });

    test('Swordsman should be created with correct stats', () => {
        const char = new Swordsman(1);
        expect(char.attack).toBe(40);
        expect(char.defence).toBe(10);
        expect(char.type).toBe('swordsman');
    });
    test('Magician should have correct stats', () => {
        const mage = new Magician(1);
        expect(mage.attack).toBe(10);
        expect(mage.defence).toBe(40);
        expect(mage.type).toBe('magician');
    });
    // --- ТЕСТЫ НА ИИ И ПЕРЕХОД МЕЖДУ УРОВНЯМИ ---

    test('should correctly calculate best move for AI', () => {
        const enemy = new Vampire(1);
        controller.positionedCharacters = [new PositionedCharacter(enemy, 8)];


        const nextMove = controller.getBestMove(8, 0, 'vampire');

        expect(nextMove).not.toBe(8);
        expect(typeof nextMove).toBe('number');
    });

    test('should level up and change theme', () => {
        const player = new Bowman(1);
        controller.positionedCharacters = [new PositionedCharacter(player, 0)];

        controller.gameState.level = 1;
        controller.gameState.currentScore = 50;

        controller.levelUpAllAndNext();

        expect(controller.gameState.level).toBe(2);
        expect(player.level).toBe(2);
        expect(gamePlay.drawUi).toHaveBeenCalled();
    });

    test('enemyTurn should execute attack if player is in range', async () => {
        const player = new Bowman(1);
        const enemy = new Vampire(1);
        controller.positionedCharacters = [
            new PositionedCharacter(player, 0),
            new PositionedCharacter(enemy, 1)
        ];
        controller.gameState.turn = 'computer';

        await controller.enemyTurn();

        expect(gamePlay.showDamage).toHaveBeenCalled();
    });

    test('should log error if positions are empty on init', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => { });

       
        jest.spyOn(controller, 'getStartingPositions').mockReturnValue([]);

        controller.init();

        expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Массив позиций пуст'));
        consoleSpy.mockRestore();
    });
});