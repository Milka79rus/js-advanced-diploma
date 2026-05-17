/**
 * Базовый класс, от которого наследуются классы персонажей
 * @property level - уровень персонажа, от 1 до 4
 * @property attack - показатель атаки
 * @property defence - показатель защиты
 * @property health - здоровье персонажа
 * @property type - строка с одним из допустимых значений:
 * swordsman
 * bowman
 * magician
 * daemon
 * undead
 * vampire
 */

export default class Character {
  constructor(level, type = 'generic', attack = 0, defence = 0) {
    this.level = 1;
    this.attack = attack;
    this.defence = defence;
    this.health = 100;
    this.type = type;


    if (new.target === Character) {
      throw new Error('Нельзя создавать экземпляр базового класса Character');
    }
    // Прокачиваем один раз здесь
    this.promoteToLevel(level);

  }


  // Метод для начальной прокачки при генерации персонажа высокого уровня
  promoteToLevel(targetLevel) {
    // Вместо вызова лечащего levelUp(), используем фиксированный прирост
    // Например, +30% к статам за каждый уровень выше первого
    const statMultiplier = 1.3;

    for (let i = 1; i < targetLevel; i++) {
      this.attack = Math.round(this.attack * statMultiplier);
      this.defence = Math.round(this.defence * statMultiplier);
      this.level += 1;
    }
  }

  levelUp() {
    // 1. Сначала считаем множитель на основе текущего (еще не восстановленного) здоровья
    const multiplier = (80 + this.health) / 100;

    // 2. Увеличиваем атаку и защиту. 
    this.attack = Math.max(this.attack, Math.round(this.attack * multiplier));
    this.defence = Math.max(this.defence, Math.round(this.defence * multiplier));

    // 3. Только ТЕПЕРЬ повышаем уровень и лечим персонажа
    this.level += 1;
    this.health = Math.min(this.health + 80, 100);
  }
}
