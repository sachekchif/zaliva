// We deliver on Sundays. This finds the Sunday an order made now is for.
export function nextSunday(from: Date): Date {
  const day = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  day.setDate(day.getDate() + ((7 - day.getDay()) % 7));
  return day;
}
export const sundayLabel = (from: Date) => 'Sunday ' + nextSunday(from).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
