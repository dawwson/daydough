export const categories = [
  { id: 'spirit', name: '영적', evaluation: 'goal' },
  { id: 'study', name: '지적', evaluation: 'goal' },
  { id: 'physical', name: '신체적', evaluation: 'goal' },
  { id: 'social', name: '사회적', evaluation: 'goal' },
  { id: 'sleep', name: '수면', evaluation: 'satisfaction' },
  { id: 'other', name: '기타', evaluation: 'satisfaction' },
  { id: 'waste', name: '버리는 시간', evaluation: 'usage' },
] as const;

export type CategoryId = (typeof categories)[number]['id'];

export function isCategoryId(value: string): value is CategoryId {
  return categories.some(({ id }) => id === value);
}
