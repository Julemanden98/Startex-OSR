
import { format, differenceInDays, isValid } from 'date-fns';

export const formatDate = (date: Date): string => {
  if (!isValid(date)) return 'N/A';
  return format(date, 'yyyy-MM-dd');
};

export const getDaysDifference = (dateLeft: Date, dateRight: Date): number => {
  return differenceInDays(dateLeft, dateRight);
};

export const parseDateFromFilename = (filename: string): Date | null => {
  // Prioritize strict yyyy-MM-dd (e.g., 2025-10-30)
  // Also supports 2025.10.30, 2025/10/30, and 2025_10_30
  const regexIso = /(\d{4})[-./_](\d{2})[-./_](\d{2})/;
  
  const matchIso = filename.match(regexIso);
  if (matchIso) {
    // matchIso[1] = year, [2] = month, [3] = day
    const year = parseInt(matchIso[1], 10);
    const month = parseInt(matchIso[2], 10) - 1; // Months are 0-indexed in JS Date
    const day = parseInt(matchIso[3], 10);
    
    const d = new Date(year, month, day);
    if (isValid(d)) return d;
  }

  // Fallback for compact YYYYMMDD
  const regexCompact = /(\d{8})/;
  const matchCompact = filename.match(regexCompact);
  if (matchCompact) {
    const s = matchCompact[1];
    const year = parseInt(s.substring(0, 4), 10);
    const month = parseInt(s.substring(4, 6), 10) - 1;
    const day = parseInt(s.substring(6, 8), 10);
    
    const d = new Date(year, month, day);
    if (isValid(d)) return d;
  }

  return null;
};
