import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';

import { createBooking } from '../api/bookings';
import { errorMessage } from '../api/errors';
import { getFacility } from '../api/facilities';
import { getSlot } from '../api/slots';
import { ArrowLeftIcon } from '../components/icons';
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
} from '../components/ui';
import { formatPrice } from '../lib/facilities';
import StepIndicator from './payment/StepIndicator';
import SummaryCard from './payment/SummaryCard';
import { invalidateBookingData } from './payment/invalidate';

/**
 * Screen 04 Sumar și plată (Figma): the chosen slot and its total; "Confirmă
 * rezervarea" makes the booking (POST /bookings); its hold starts there
 * (DESIGN §5, 15 and 17).
 */
export default function SummaryPage() {
  const { slotId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const slot = useQuery({
    queryKey: ['slot', slotId],
    queryFn: () => getSlot(slotId),
    retry: false,
  });
  const facilityId = slot.data?.facilityId;
  const facility = useQuery({
    queryKey: ['facility', String(facilityId)],
    queryFn: () => getFacility(facilityId),
    enabled: facilityId !== undefined,
  });

  const book = useMutation({
    mutationFn: () => createBooking(slotId),
    onSuccess: (booking) => {
      invalidateBookingData(queryClient);
      if (booking.status === 'pending') {
        navigate(`/rezervari/${booking.id}/plata`);
      } else {
        navigate(`/rezervari/${booking.id}`, {
          state: { notice: 'Rezervarea a fost confirmată.' },
        });
      }
    },
  });

  const backTo = facilityId ? `/facilitati/${facilityId}` : '/calendar';

  function renderBody() {
    if (slot.isPending || (slot.isSuccess && facility.isPending)) {
      return <LoadingState />;
    }
    if (slot.isError) {
      return (
        <div className="flex flex-col items-start gap-3">
          <ErrorState text={errorMessage(slot.error)} />
          <ButtonLink to="/calendar">Înapoi la calendar</ButtonLink>
        </div>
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
    const isFree = slot.data.price === 0;
    return (
      <div className="flex flex-col gap-6 md:grid md:grid-cols-[1fr_380px] md:items-start md:gap-8">
        <Card className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Plată</h2>
          {/* TODO(CB-29): the real payment processor's form goes here; the
              payment itself is simulated on /rezervari/:id/plata. */}
          <p className="text-text-secundar">
            {isFree
              ? 'Acest interval este gratuit, nu trebuie să plătești nimic.'
              : `Suma de plată: ${formatPrice(slot.data.price)}. Plata se face la pasul următor.`}
          </p>
          {book.isError && (
            <div className="flex flex-col items-start gap-2">
              <ErrorState text={errorMessage(book.error)} />
              <Link
                to={backTo}
                className="text-sm font-bold text-principala hover:underline"
              >
                Alege alt interval
              </Link>
            </div>
          )}
          <Button disabled={book.isPending} onClick={() => book.mutate()}>
            Confirmă rezervarea
          </Button>
        </Card>
        <SummaryCard
          facility={facility.data}
          slot={slot.data}
          places={facility.data.capacity}
          total={slot.data.price}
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
      <StepIndicator current={2} />
      <h1 className="text-[28px] font-bold md:text-[32px]">Sumar și plată</h1>
      <p className="text-text-secundar">
        Verifică detaliile și confirmă rezervarea.
      </p>
      {renderBody()}
    </div>
  );
}
