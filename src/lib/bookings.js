import { formatTime } from './dates';
import { formatDate } from './format';

// One label per BookingStatus of the API.
export const BOOKING_STATUS_LABELS = {
  pending: 'În așteptare',
  confirmed: 'Confirmată',
  checked_in: 'Check-in efectuat',
  cancelled: 'Anulată',
  released: 'Eliberată',
  no_show: 'Neprezentare',
};

export const BOOKING_BADGE_STYLES = {
  pending: 'bg-[#fff1e0] text-[#9a3412]',
  confirmed: 'bg-[#e7f6ec] text-[#166534]',
  checked_in: 'bg-[#e7f6ec] text-[#166534]',
  cancelled: 'bg-gray-100 text-gray-600',
  released: 'bg-gray-100 text-gray-600',
  no_show: 'bg-red-50 text-red-800',
};

/** E.g. "24 octombrie 2026 · 18:00–19:00". */
export function bookingWhen(slot) {
  return `${formatDate(slot.startsAt)} · ${formatTime(slot.startsAt)}–${formatTime(slot.endsAt)}`;
}
