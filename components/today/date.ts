export function toIsoDate(date: Date) {
  return date.toISOString().split('T')[0];
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function isBeforeDay(a: string, b: string) {
  return a < b;
}

export function formatLongDate(date: Date) {
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}
