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

/**
 * POST /bookings: books the slot for the signed-in user as captain. The
 * booking is `pending` (hold until `holdExpiresAt`) when the slot costs
 * money, `confirmed` when it is free. Errors: 409 SLOT_TAKEN or
 * FACILITY_CLOSED, 422 MONTHLY_LIMIT_REACHED or SLOT_IN_PAST, 403
 * ACCOUNT_BLOCKED, 404 NOT_FOUND.
 * @param {number|string} slotId
 * @return {Promise<Object>} the created booking
 */
export async function createBooking(slotId) {
  const { data } = await client.post('/bookings', { slotId: Number(slotId) });
  return data;
}

/**
 * POST /bookings/{id}/payments: pays a pending booking. The payment processor
 * is simulated by the API (`tok_test_decline` is declined, any other token
 * accepted). Errors: 402 PAYMENT_DECLINED (the booking stays pending), 409
 * ALREADY_PAID or ALREADY_CANCELLED, 403 FORBIDDEN.
 * @param {number|string} id
 * @param {string} providerToken
 * @return {Promise<{payment: Object, booking: Object}>}
 */
export async function payBooking(id, providerToken) {
  const { data } = await client.post(`/bookings/${id}/payments`, {
    method: 'card',
    providerToken,
  });
  return data;
}
