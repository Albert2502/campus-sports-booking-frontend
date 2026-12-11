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
