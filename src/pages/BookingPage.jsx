import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useParams } from 'react-router';

import { getBooking } from '../api/bookings';
import { errorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { CheckIcon } from '../components/icons';
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
} from '../components/ui';
import { dayOf, formatLongDay, formatTime } from '../lib/dates';
import { PARTICIPANT_STATUS_LABELS, freeCancelText } from '../lib/bookings';
import { formatPrice } from '../lib/facilities';
import BookingStatusBadge from './bookings/BookingStatusBadge';
import CancelDialog from './bookings/CancelDialog';

const TITLES = {
  confirmed: 'Rezervare confirmată',
  checked_in: 'Rezervare confirmată',
  pending: 'Rezervare în așteptare',
  cancelled: 'Rezervare anulată',
  released: 'Rezervare eliberată',
  no_show: 'Rezervare neprezentată',
};

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-text-secundar">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}

function Participants({ participants }) {
  if (participants.length === 0) {
    return null;
  }
  return (
    <div>
      <h3 className="mb-2 font-bold">Participanți</h3>
      <ul className="flex flex-col gap-1 text-sm">
        {participants.map((participant) => (
          <li
            key={participant.user.id}
            className="flex items-center justify-between gap-3"
          >
            <span>
              {participant.user.fullName}
              {participant.isCaptain && ' (căpitan)'}
            </span>
            <span className="text-text-secundar">
              {PARTICIPANT_STATUS_LABELS[participant.status]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Screen 05 Rezervare confirmată (Figma), data from GET /bookings/{id}. */
export default function BookingPage() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const notice = useLocation().state?.notice;
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);

  const booking = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => getBooking(bookingId),
  });

  function onCancelled(cancelled) {
    queryClient.setQueryData(['booking', bookingId], cancelled);
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    setDialogOpen(false);
  }

  if (booking.isPending) {
    return <LoadingState />;
  }
  if (booking.isError) {
    return (
      <div className="mx-auto max-w-5xl">
        <ErrorState
          text={errorMessage(booking.error)}
          onRetry={() => booking.refetch()}
        />
      </div>
    );
  }

  const data = booking.data;
  const { slot } = data;
  const isCaptain = data.captain.id === user.id;
  const isConfirmed = data.status === 'confirmed';
  // freeCancelUntil is null once the booking no longer holds its slot.
  const canCancel = isCaptain && Boolean(data.freeCancelUntil);
  const deadline = freeCancelText(data.freeCancelUntil);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      {isConfirmed && (
        <span
          className="flex size-14 items-center justify-center rounded-full bg-[#e7f6ec] text-[#166534]"
          aria-hidden="true"
        >
          <CheckIcon className="size-8" />
        </span>
      )}
      <h1 className="text-[28px] font-bold md:text-[32px]">
        {TITLES[data.status]}
      </h1>
      {notice && (
        <p role="status" className="font-bold text-[#166534]">
          {notice}
        </p>
      )}
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[300px_1fr] md:items-start md:gap-6">
        {isCaptain && isConfirmed && (
          <Card>
            {/* TODO(CB-31): show the QR code once the backend serves it
                (GET /bookings/{id}/qr; the API has no image yet). */}
            <p className="text-sm text-text-secundar">
              Codul QR de acces nu este disponibil încă.
            </p>
          </Card>
        )}
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">{slot.facilityName}</h2>
            <BookingStatusBadge status={data.status} />
          </div>
          <dl className="flex flex-col gap-3">
            <Detail label="Data">{formatLongDay(dayOf(slot.startsAt))}</Detail>
            <Detail label="Ora">
              {formatTime(slot.startsAt)}–{formatTime(slot.endsAt)}
            </Detail>
            <Detail label="Sport și locuri">
              {slot.sportName} · {data.totalPlaces} jucători
            </Detail>
            <Detail label="Preț">{formatPrice(data.amountDue)}</Detail>
            <Detail label="Căpitan">{data.captain.fullName}</Detail>
          </dl>
          <Participants participants={data.participants ?? []} />
          {data.status === 'cancelled' && (
            <p role="status" className="font-bold">
              Rezervarea a fost anulată.
              {data.cancelReason && ` Motiv: ${data.cancelReason}`}
            </p>
          )}
          {deadline && <p className="text-sm text-text-secundar">{deadline}</p>}
          {isCaptain && data.status === 'pending' && (
            <ButtonLink to={`/rezervari/${data.id}/plata`}>Plătește</ButtonLink>
          )}
          {canCancel && (
            <Button variant="outline" onClick={() => setDialogOpen(true)}>
              Anulează rezervarea
            </Button>
          )}
          <ButtonLink to="/rezervari">Rezervările mele</ButtonLink>
        </Card>
      </div>
      {dialogOpen && (
        <CancelDialog
          booking={data}
          onClose={() => setDialogOpen(false)}
          onCancelled={onCancelled}
        />
      )}
    </div>
  );
}
