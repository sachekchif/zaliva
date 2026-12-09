export function placesText(taken: number, total: number): string {
  if (taken >= total) return 'The crew is full. Join the waiting list';
  if (taken === 0) return `All ${total} founding places are open`;
  if (taken < 10) return `${total - taken} of ${total} founding places left`;
  return `${taken} of ${total} crew places taken`;
}
export const bottlesText = (sold: number, total: number) => `${Math.max(0, total - sold)} of ${total} bottles left this round`;
