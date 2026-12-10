import client from './client';

/**
 * GET /rules: the booking rules (monthly limit, free cancellation, ...).
 * @return {Promise<Object>}
 */
export async function getRules() {
  const { data } = await client.get('/rules');
  return data;
}
