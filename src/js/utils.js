/**
 * @todo
 * @param index - индекс поля
 * @param boardSize - размер квадратного поля (в длину или ширину)
 * @returns строка - тип ячейки на поле:
 *
 * top-left
 * top-right
 * top
 * bottom-left
 * bottom-right
 * bottom
 * right
 * left
 * center
 *
 * @example
 * ```js
 * calcTileType(0, 8); // 'top-left'
 * calcTileType(1, 8); // 'top'
 * calcTileType(63, 8); // 'bottom-right'
 * calcTileType(7, 7); // 'left'
 * ```
 * */
export function calcTileType(index, boardSize) {
  const row = Math.floor(index / boardSize); // Номер строки (от 0 до boardSize - 1)
  const col = index % boardSize;            // Номер колонки (от 0 до boardSize - 1)

  // 1. Проверяем углы
  if (row === 0 && col === 0) return 'top-left';
  if (row === 0 && col === boardSize - 1) return 'top-right';
  if (row === boardSize - 1 && col === 0) return 'bottom-left';
  if (row === boardSize - 1 && col === boardSize - 1) return 'bottom-right';

  // 2. Проверяем верхнюю и нижнюю границы
  if (row === 0) return 'top';
  if (row === boardSize - 1) return 'bottom';

  // 3. Проверяем левую и правую границы
  if (col === 0) return 'left';
  if (col === boardSize - 1) return 'right';

  // 4. Все остальное — центр
  return 'center';
}

export function calcHealthLevel(health) {
  if (health < 15) {
    return 'critical';
  }

  if (health < 50) {
    return 'normal';
  }

  return 'high';
}
export function formatCharacterStats(level, attack, defence, health) {
  return `\u{1F396}${level} \u{2694}${attack} \u{1F6E1}${defence} \u{2764}${health}`;
}
