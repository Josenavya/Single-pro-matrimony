/**
 * Helper to robustly parse date/timestamp from Firestore or string format.
 */
export const parseDate = (val: any): Date => {
  if (!val) return new Date();
  // Firestore Timestamp object
  if (typeof val.toDate === 'function') {
    return val.toDate();
  }
  // Firestore Timestamp serialization fallback
  if (val.seconds !== undefined) {
    return new Date(val.seconds * 1000);
  }
  // Date object
  if (val instanceof Date) {
    return val;
  }
  const parsed = new Date(val);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

/**
 * Returns text for date separator headers ("Today", "Yesterday", or formatted date).
 */
export const getDateSeparatorText = (date: Date): string => {
  const today = new Date();
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const yesterdayDay = todayDay - 86400000;
  const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

  if (targetDay === todayDay) {
    return "Today";
  } else if (targetDay === yesterdayDay) {
    return "Yesterday";
  } else {
    return date.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
};
