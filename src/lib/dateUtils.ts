const MONTHS_SHORT_TR = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

const MONTHS_FULL_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export const DAYS_SHORT_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Pazar, 1 = Pzt
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function getWeekDays(anchorDate: Date): {
  date: Date;
  dateKey: string;
  dayName: string;
  dayNumber: number;
  isToday: boolean;
}[] {
  const monday = getMondayOfWeek(anchorDate);
  const todayKey = toDateKey(new Date());

  return Array.from({ length: 7 }, (_, idx) => {
    const d = addDays(monday, idx);
    const key = toDateKey(d);
    return {
      date: d,
      dateKey: key,
      dayName: DAYS_SHORT_TR[idx],
      dayNumber: d.getDate(),
      isToday: key === todayKey,
    };
  });
}

export function formatWeekHeader(anchorDate: Date): string {
  const monday = getMondayOfWeek(anchorDate);
  const sunday = addDays(monday, 6);
  const currentMonday = getMondayOfWeek(new Date());

  if (toDateKey(monday) === toDateKey(currentMonday)) {
    return 'Bu Hafta';
  }
  const prevMonday = addDays(currentMonday, -7);
  if (toDateKey(monday) === toDateKey(prevMonday)) {
    return 'Geçen Hafta';
  }
  const nextMonday = addDays(currentMonday, 7);
  if (toDateKey(monday) === toDateKey(nextMonday)) {
    return 'Gelecek Hafta';
  }

  if (monday.getMonth() === sunday.getMonth()) {
    return `${monday.getDate()} – ${sunday.getDate()} ${MONTHS_SHORT_TR[monday.getMonth()]}`;
  }
  return `${monday.getDate()} ${MONTHS_SHORT_TR[monday.getMonth()]} – ${sunday.getDate()} ${MONTHS_SHORT_TR[sunday.getMonth()]}`;
}

export function formatWeekSubrange(anchorDate: Date): string {
  const monday = getMondayOfWeek(anchorDate);
  const sunday = addDays(monday, 6);
  if (monday.getMonth() === sunday.getMonth()) {
    return `${monday.getDate()} – ${sunday.getDate()} ${MONTHS_FULL_TR[monday.getMonth()]}`;
  }
  return `${monday.getDate()} ${MONTHS_SHORT_TR[monday.getMonth()]} – ${sunday.getDate()} ${MONTHS_SHORT_TR[sunday.getMonth()]}`;
}

export function formatTurkishShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getDate()} ${MONTHS_SHORT_TR[d.getMonth()]}`;
}

export function formatTurkishFullDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getDate()} ${MONTHS_FULL_TR[d.getMonth()]} ${d.getFullYear()}`;
}
