export function parseGoalHours(value: string) {
  if (!value.trim()) return undefined;
  const hours = Number(value);
  if (!/^\d+$/.test(value.trim()) || !Number.isSafeInteger(hours)) {
    throw new Error('목표 시간은 0 이상의 정수로 입력하세요.');
  }
  return hours;
}

export function attainment(actual: number, goal: number | undefined) {
  return goal ? Math.round((actual / goal) * 100) + '%' : '—';
}
