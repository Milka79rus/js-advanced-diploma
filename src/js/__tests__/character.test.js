import Character from '../Character';
import Bowman from '../characters/Bowman';
import { characterGenerator, generateTeam } from '../generators';
import Vampire from '../characters/Vampire';
import Undead from '../characters/Undead';
import Daemon from '../characters/Daemon';
import PositionedCharacter from '../PositionedCharacter';


test('Enemy classes should be instantiated correctly', () => {
    const monsters = [
        { Class: Vampire, type: 'vampire', attack: 25 },
        { Class: Undead, type: 'undead', attack: 40 },
        { Class: Daemon, type: 'daemon', attack: 10 },
    ];

    monsters.forEach(({ Class, type, attack }) => {
        const unit = new Class(1);
        expect(unit.type).toBe(type);
        expect(unit.attack).toBe(attack);
    });
});

test('should throw error when creating new Character', () => {
    expect(() => new Character(1)).toThrow('Нельзя создавать экземпляр базового класса Character');
});

test('should not throw error when creating new Bowman', () => {
    expect(() => new Bowman(1)).not.toThrow();
});

test('Bowman should have correct initial stats', () => {
    const bowman = new Bowman(1);
    const expected = {
        level: 1,
        attack: 25,
        defence: 25,
        health: 100,
        type: 'bowman'
    };
    expect(bowman).toEqual(expect.objectContaining(expected));
});

test('characterGenerator should provide infinite characters', () => {
    const playerTypes = [Bowman];
    const generator = characterGenerator(playerTypes, 1);
    for (let i = 0; i < 10; i++) {
        const char = generator.next().value;
        expect(char).toBeInstanceOf(Bowman);
    }
});

test('generateTeam should create correct number of characters with correct levels', () => {
    const playerTypes = [Bowman];
    const team = generateTeam(playerTypes, 3, 5);
    expect(team.characters.length).toBe(5);
    team.characters.forEach(char => {
        expect(char.level).toBeGreaterThanOrEqual(1);
        expect(char.level).toBeLessThanOrEqual(3);
    });
});
test('levelUp should increase stats and heal character', () => {
    const bowman = new Bowman(1);
    bowman.health = 80;
    const attackBefore = bowman.attack;

    bowman.levelUp();

    expect(bowman.level).toBe(2);
    expect(bowman.attack).toBeGreaterThan(attackBefore);
    expect(bowman.health).toBe(100);
});


test('PositionedCharacter should hold character and position', () => {
    const char = new Bowman(1);
    const positioned = new PositionedCharacter(char, 10);
    expect(positioned.character).toBe(char);
    expect(positioned.position).toBe(10);
});


describe('PositionedCharacter', () => {
    test('should create instance correctly', () => {
        const char = new Bowman(1);
        const positioned = new PositionedCharacter(char, 10);
        expect(positioned.character).toBe(char);
        expect(positioned.position).toBe(10);
    });

    test('should throw error if character is not a Character instance', () => {
        expect(() => new PositionedCharacter('not a character', 10)).toThrow();
    });

    test('should throw error if position is not a number', () => {
        const char = new Bowman(1);
        expect(() => new PositionedCharacter(char, 'first')).toThrow();
    });
});