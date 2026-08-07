/**
 * dateValidation.ts — Shared date validation helpers.
 */

export function getTodayDateString(): string {
  // Returns today's date in YYYY-MM-DD local format
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function isValidFutureOrTodayDate(dateString: string): boolean {
  if (!dateString) return true; // Let required rules handle empty check
  
  // Parse selected date and today's date in local timezone
  const selectedDate = new Date(dateString);
  selectedDate.setHours(0, 0, 0, 0);
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return selectedDate.getTime() >= today.getTime();
}

export function isDateValidForSubmission(selectedDate: string, originalDate?: string | null): boolean {
  // If editing and the date is unmodified, allow it to remain (handles historic records)
  if (originalDate && selectedDate === originalDate) {
    return true;
  }
  return isValidFutureOrTodayDate(selectedDate);
}
