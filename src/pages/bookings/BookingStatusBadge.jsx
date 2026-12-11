import {
  BOOKING_BADGE_STYLES,
  BOOKING_STATUS_LABELS,
} from '../../lib/bookings';

export default function BookingStatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${BOOKING_BADGE_STYLES[status]}`}
    >
      {BOOKING_STATUS_LABELS[status]}
    </span>
  );
}
