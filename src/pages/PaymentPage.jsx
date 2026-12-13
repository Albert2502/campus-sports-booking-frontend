import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { cancelBooking, getBooking, payBooking } from '../api/bookings';
import { errorCode, errorMessage } from '../api/errors';
import { getFacility } from '../api/facilities';
import { useAuth } from '../auth/AuthContext';
import { ArrowLeftIcon, CheckIcon } from '../components/icons';
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
} from '../components/ui';
import { formatTime } from '../lib/dates';
import { freeCancelText } from '../lib/bookings';
import { formatPrice } from '../lib/facilities';
import StepIndicator from './payment/StepIndicator';
import SummaryCard from './payment/SummaryCard';
import { invalidateBookingData } from './payment/invalidate';

// The API simulates the processor: this token is declined, any other accepted.
const TOKEN_ACCEPT = 'tok_test_visa';
const TOKEN_DECLINE = 'tok_test_decline';

const PAID_STATUSES = ['confirmed', 'checked_in'];
const INACTIVE_STATUSES = ['cancelled', 'released', 'no_show'];

/**
 * The payment step of a pending booking, with a simulated processor (the
 * owner's decision: no real card form). Route /rezervari/:bookingId/plata.
 */
export default function PaymentPage() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [accepted, setAccepted] = useState(null);
  // What a 409 answer says about the booking, before the refetch arrives.
  const [conflict, setConflict] = useState(null);

  const booking = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => getBooking(bookingId),
  });
  const facilityId = booking.data?.slot.facilityId;
  const facility = useQuery({
    queryKey: ['facility', String(facilityId)],
    queryFn: () => getFacility(facilityId),
    enabled: facilityId !== undefined,
  });

  // A 409 means the booking changed meanwhile (paid elsewhere, cancelled, or
  // its hold expired): show that state instead of the payment box.
  function onConflict(error) {
    const code = errorCode(error);
    if (code === 'ALREADY_PAID') {
      setConflict('paid');
    } else if (code === 'ALREADY_CANCELLED') {
      setConflict('inactive');
    } else {
      return;
    }
    booking.refetch();
  }

  const pay = useMutation({
    mutationFn: (token) => payBooking(bookingId, token),
    onSuccess: (result) => {
      queryClient.setQueryData(['booking', bookingId], result.booking);
      invalidateBookingData(queryClient);
      setAccepted(result.payment);
    },
    onError: onConflict,
  });

  const cancel = useMutation({
    mutationFn: () => cancelBooking(bookingId),
    onSuccess: () => {
      invalidateBookingData(queryClient);
      queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      navigate(`/facilitati/${facilityId}`);
    },
    onError: onConflict,
  });

  const backTo = facilityId ? `/facilitati/${facilityId}` : '/calendar';
  const step = accepted ? 3 : 2;

  function renderBody() {
    if (booking.isPending || (booking.isSuccess && facility.isPending)) {
      return <LoadingState />;
    }
    if (booking.isError) {
      return (
        <ErrorState
          text={errorMessage(booking.error)}
          onRetry={() => booking.refetch()}
        />
      );
    }
    if (facility.isError) {
      return (
        <ErrorState
          text={errorMessage(facility.error)}
          onRetry={() => facility.refetch()}
        />
      );
    }
    const data = booking.data;
    if (data.captain.id !== user.id) {
      return <ErrorState text="Doar căpitanul poate plăti rezervarea." />;
    }
    const bookingLink = (
      <ButtonLink to={`/rezervari/${data.id}`}>Vezi rezervarea</ButtonLink>
    );

    if (accepted) {
      return (
        <Card>
          <div role="status" className="flex flex-col items-start gap-4">
            <span
              className="flex size-14 items-center justify-center rounded-full bg-[#e7f6ec] text-[#166534]"
              aria-hidden="true"
            >
              <CheckIcon className="size-8" />
            </span>
            <h2 className="text-xl font-bold">Plata a fost acceptată</h2>
            <p>
              Suma: <strong>{formatPrice(accepted.amount)}</strong>
              <br />
              Referință: {accepted.providerRef}
            </p>
            <p>Rezervarea ta este confirmată.</p>
            {bookingLink}
          </div>
        </Card>
      );
    }
    const isPaid = conflict === 'paid' || PAID_STATUSES.includes(data.status);
    const isInactive =
      conflict === 'inactive' || INACTIVE_STATUSES.includes(data.status);
    if (isPaid) {
      return (
        <Card className="flex flex-col items-start gap-4">
          <p role="status" className="font-bold">
            Rezervarea este deja plătită.
          </p>
          {bookingLink}
        </Card>
      );
    }
    if (isInactive) {
      return (
        <Card className="flex flex-col items-start gap-4">
          <p role="status" className="font-bold">
            Rezervarea nu mai este activă.
          </p>
          <ButtonLink to={backTo}>Alege alt interval</ButtonLink>
        </Card>
      );
    }

    const amount = formatPrice(data.amountDue);
    const declined = pay.isError && errorCode(pay.error) === 'PAYMENT_DECLINED';
    return (
      <div className="flex flex-col gap-6 md:grid md:grid-cols-[1fr_380px] md:items-start md:gap-8">
        <Card className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Plată</h2>
          <p>
            Suma de plată: <strong>{amount}</strong>
          </p>
          {data.holdExpiresAt && (
            <p className="text-sm text-text-secundar">
              Intervalul e reținut până la {formatTime(data.holdExpiresAt)}.
            </p>
          )}
          {/* TODO(CB-29): replace this box with the real payment processor's
              widget; until then the API simulates the processor. */}
          <div className="flex flex-col gap-3 rounded-xl border border-dashed border-bordura bg-fundal p-4">
            <h3 className="font-bold">Procesator de plăți (simulat)</h3>
            <p className="text-sm text-text-secundar">
              Aici se integrează procesatorul de plăți real. Nu se introduc date
              de card.
            </p>
            {declined ? (
              <div className="flex flex-col gap-3">
                <ErrorState text={errorMessage(pay.error)} />
                <Button variant="outline" onClick={() => pay.reset()}>
                  Încearcă din nou
                </Button>
                <Button
                  variant="outline"
                  disabled={cancel.isPending}
                  onClick={() => cancel.mutate()}
                >
                  Anulează rezervarea
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <Button
                  disabled={pay.isPending}
                  onClick={() => pay.mutate(TOKEN_ACCEPT)}
                >
                  Plătește {amount}
                </Button>
                <Button
                  variant="outline"
                  disabled={pay.isPending}
                  onClick={() => pay.mutate(TOKEN_DECLINE)}
                >
                  Simulează plată refuzată
                </Button>
              </div>
            )}
          </div>
          {pay.isError && !declined && (
            <ErrorState text={errorMessage(pay.error)} />
          )}
          {cancel.isError && <ErrorState text={errorMessage(cancel.error)} />}
        </Card>
        <SummaryCard
          facility={facility.data}
          slot={data.slot}
          places={data.totalPlaces}
          total={data.amountDue}
          note={freeCancelText(data.freeCancelUntil)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <Link
        to={backTo}
        className="flex items-center gap-2 self-start text-sm font-bold hover:underline"
      >
        <ArrowLeftIcon className="size-4" />
        Înapoi
      </Link>
      <StepIndicator current={step} />
      <h1 className="text-[28px] font-bold md:text-[32px]">Sumar și plată</h1>
      {renderBody()}
    </div>
  );
}
