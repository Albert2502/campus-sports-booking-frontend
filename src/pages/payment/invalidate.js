/**
 * Refreshes what a new, paid or cancelled booking changes on other screens:
 * the lists, the monthly count and the free slots.
 * @param {import('@tanstack/react-query').QueryClient} queryClient
 */
export function invalidateBookingData(queryClient) {
  for (const key of [
    'bookings',
    'me',
    'facility-slots',
    'slots',
    'free-days',
  ]) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
}
