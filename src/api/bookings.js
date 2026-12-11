import client from './client';

/**
 * GET /bookings: the user's bookings (as captain or player), one page.
 * @param {{scope: ('upcoming'|'past'), page: number, pageSize: number}} query
 *     `upcoming` = the slot has not ended, soonest first; `past` = ended,
 *     latest first
 * @return {Promise<{items: Array<Object>, meta: {page: number, pageSize:
 *     number, total: number}}>}
 */
export async function getBookings({ scope, page, pageSize }) {
  const { data } = await client.get('/bookings', {
    params: { scope, page, pageSize },
  });
  return data;
}

/**
 * GET /bookings/{id}: the booking with its facility, participants and
 * payments (403 for someone who is not part of it).
 * @param {number|string} id
 * @return {Promise<Object>}
 */
export async function getBooking(id) {
  const { data } = await client.get(`/bookings/${id}`);
  return data;
}

/**
 * POST /bookings/{id}/cancel: the captain's free cancellation. 422
 * CANCEL_WINDOW_PASSED when it is too late or the booking is paid, 409
 * ALREADY_CANCELLED.
 * @param {number|string} id
 * @return {Promise<Object>} the cancelled booking
 */
export async function cancelBooking(id) {
  const { data } = await client.post(`/bookings/${id}/cancel`);
  return data;
}
