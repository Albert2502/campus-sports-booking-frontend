import { Link } from 'react-router';

import { formatPrice } from '../../lib/facilities';
import { bookingWhen } from '../../lib/bookings';
import { Card } from '../../components/ui';
import BookingStatusBadge from './BookingStatusBadge';

const LINK_BUTTON =
  'inline-flex h-11 items-center justify-center rounded-lg px-4 text-sm font-bold text-principala ring-1 ring-principala hover:bg-fundal';

function Details({ booking }) {
  return (
    <Link
      to={`/rezervari/${booking.id}`}
      aria-label={`Detalii ${booking.slot.facilityName}`}
      className={LINK_BUTTON}
    >
      Detalii
    </Link>
  );
}

function MobileCards({ bookings }) {
  return (
    <ul className="flex flex-col gap-4 md:hidden" aria-label="Rezervări">
      {bookings.map((booking) => (
        <li key={booking.id}>
          <Card className="flex flex-col gap-2">
            <h3 className="text-xl font-bold">{booking.slot.facilityName}</h3>
            <p>
              {booking.slot.sportName} · {booking.totalPlaces} jucători ·{' '}
              {formatPrice(booking.amountDue)}
            </p>
            <p>{bookingWhen(booking.slot)}</p>
            <p>
              <BookingStatusBadge status={booking.status} />
            </p>
            <Details booking={booking} />
          </Card>
        </li>
      ))}
    </ul>
  );
}

const HEADERS = ['Facilitate', 'Sport', 'Data și ora', 'Preț', 'Stare', ''];

function DesktopTable({ bookings }) {
  return (
    <div className="hidden overflow-hidden rounded-2xl bg-suprafata shadow-sm ring-1 ring-bordura md:block">
      <table className="w-full text-left" aria-label="Rezervări">
        <thead className="bg-principala text-sm font-bold text-white">
          <tr>
            {HEADERS.map((header, index) => (
              <th key={index} scope="col" className="px-4 py-3">
                {header}
                {header === '' && <span className="sr-only">Acțiuni</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-bordura">
          {bookings.map((booking) => (
            <tr key={booking.id}>
              <th scope="row" className="px-4 py-3 font-bold">
                {booking.slot.facilityName}
              </th>
              <td className="px-4 py-3">{booking.slot.sportName}</td>
              <td className="px-4 py-3">{bookingWhen(booking.slot)}</td>
              <td className="px-4 py-3">{formatPrice(booking.amountDue)}</td>
              <td className="px-4 py-3">
                <BookingStatusBadge status={booking.status} />
              </td>
              <td className="px-4 py-3 text-right">
                <Details booking={booking} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The bookings as cards on phones and a table on desktop (Figma 06).
 * @param {{bookings: Array<Object>}} props
 */
export default function BookingList({ bookings }) {
  return (
    <>
      <MobileCards bookings={bookings} />
      <DesktopTable bookings={bookings} />
    </>
  );
}
