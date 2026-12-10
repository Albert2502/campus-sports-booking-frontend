import client from './client';

/**
 * GET /slots for one day: the slots the server lets this user see, with their
 * `availability` (free, occupied, closed), ordered by facility and hour.
 * @param {{date: string, facilityId: (number|undefined),
 *     sportId: (?number|undefined), fromTime: (?string|undefined),
 *     toTime: (?string|undefined)}} filter `date` as YYYY-MM-DD; a missing
 *     or null filter means no filter
 * @return {Promise<Array<Object>>}
 */
export async function getSlots({
  date,
  facilityId,
  sportId,
  fromTime,
  toTime,
}) {
  const params = { date };
  if (facilityId) {
    params.facilityId = facilityId;
  }
  if (sportId) {
    params.sportId = sportId;
  }
  if (fromTime && toTime) {
    params.fromTime = fromTime;
    params.toTime = toTime;
  }
  const { data } = await client.get('/slots', { params });
  return data;
}

/**
 * GET /slots/{id}: 404 for a slot this user may not see.
 * @param {number|string} id
 * @return {Promise<Object>}
 */
export async function getSlot(id) {
  const { data } = await client.get(`/slots/${id}`);
  return data;
}

/**
 * GET /slots?from&to&available=true: the free slots of an interval (at most
 * 31 days, the API's limit).
 * @param {Date} from
 * @param {Date} to
 * @param {number=} facilityId only this facility's slots
 * @return {Promise<Array<Object>>}
 */
export async function getFreeSlotsBetween(from, to, facilityId) {
  const { data } = await client.get('/slots', {
    params: {
      from: from.toISOString(),
      to: to.toISOString(),
      available: true,
      // axios leaves out undefined parameters.
      facilityId,
    },
  });
  return data;
}
