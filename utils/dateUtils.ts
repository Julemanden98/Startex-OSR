
import { format, differenceInDays, parseISO, isValid } from 'date-fns';

export const formatDate = (date: Date): string => {
  if (!isValid(date)) return 'N/A';
  return format(date, 'yyyy-MM-dd');
};

export const getDaysDifference = (dateLeft: Date, dateRight: Date): number => {
  return differenceInDays(dateLeft, dateRight);
};

export const parseDateFromFilename = (filename: string): Date | null => {
  // Prioritize strict yyyy-MM-dd (e.g., 2025-10-30)
  // Also supports 2025.10.30 and 2025/10/30
  const regexIso = /(\d{4})[-./](\d{2})[-./](\d{2})/;
  
  const matchIso = filename.match(regexIso);
  if (matchIso) {
    // matchIso[1] = year, [2] = month, [3] = day
    const d = new Date(`${matchIso[1]}-${matchIso[2]}-${matchIso[3]}`);
    if (isValid(d)) return d;
  }

  // Fallback for compact YYYYMMDD
  const regexCompact = /(\d{8})/;
  const matchCompact = filename.match(regexCompact);
  if (matchCompact) {
    const s = matchCompact[1];
    const d = new Date(`${s.substring(0, 4)}-${s.substring(4, 6)}-${s.substring(6, 8)}`);
    if (isValid(d)) return d;
  }

  return null;
};
