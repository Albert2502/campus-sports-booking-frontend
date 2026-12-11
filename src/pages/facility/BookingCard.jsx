import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useCallback, useState } from 'react';
import { useNavigate } from 'react-router';

import { errorMessage } from '../../api/errors';
import { getSlot, getSlots } from '../../api/slots';
import { Button, Card, ErrorState, LoadingState } from '../../components/ui';
import { dayOf, formatLongDay, formatTime, today } from '../../lib/dates';
import { formatHourlyPrice, formatPrice } from '../../lib/facilities';
import SlotButton from '../calendar/SlotButton';
import LimitText from './LimitText';

const MINUTE_MS = 60 * 1000;

// Loaded on first open, as on screen 02.
const DatePickerPanel = lazy(() => import('../calendar/DatePickerPanel'));

/** The day's slots that have not started; the others cannot be booked. */
async function getComingSlots(facilityId, day) {
  const slots = await getSlots({ date: day, facilityId });
  const now = new Date();
  return slots.filter((slot) => new Date(slot.startsAt) > now);
}

function minutesOf(slot) {
  return (new Date(slot.endsAt) - new Date(slot.startsAt)) / MINUTE_MS;
}

/**
 * "Rezervă" of screen 03: the day, its slots, the total and the button,
 * which needs a free slot. On phones the button is in a bar fixed above the
 * menu (Figma).
 * @param {{facility: Object, linkedSlotId: ?string}} props `linkedSlotId`:
 *     the slot chosen on screen 02 (`?interval=`), selected at first
 */
export default function BookingCard({ facility, linkedSlotId }) {
  const navigate = useNavigate();
  const [firstDay] = useState(today);
  // What the user chose here; null until then, when the linked slot counts.
  const [choice, setChoice] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  const linked = useQuery({
    queryKey: ['slot', linkedSlotId],
    queryFn: () => getSlot(linkedSlotId),
    enabled: linkedSlotId !== null,
    retry: false,
  });
  // A wrong link (no such slot, or another facility's) is simply ignored.
  const linkedSlot =
    linked.data?.facilityId === facility.id ? linked.data : null;
  const linkedDay = linkedSlot ? dayOf(linkedSlot.startsAt) : firstDay;

  // A linked slot of a past day opens today.
  const day = choice?.day ?? (linkedDay < firstDay ? firstDay : linkedDay);
  const wantedId = choice ? choice.slotId : (linkedSlot?.id ?? null);

  const slots = useQuery({
    queryKey: ['facility-slots', facility.id, day],
    queryFn: () => getComingSlots(facility.id, day),
    enabled: !linked.isLoading,
  });
  const selected =
    slots.data?.find(
      (slot) => slot.id === wantedId && slot.availability === 'free',
    ) ?? null;
  const measured = selected ?? slots.data?.[0];

  function renderSlots() {
    if (slots.isPending) {
      return <LoadingState />;
    }
    if (slots.isError) {
      return (
        <ErrorState
          text={errorMessage(slots.error)}
          onRetry={() => slots.refetch()}
        />
      );
    }
    if (slots.data.length === 0) {
      return (
        <p className="py-4 text-sm text-text-secundar">
          Nu există intervale pentru ziua aleasă.
        </p>
      );
    }
    return (
      <ul className="grid grid-cols-3 gap-3" aria-label="Intervale">
        {slots.data.map((slot) => (
          <li key={slot.id}>
            <SlotButton
              slot={slot}
              selected={slot === selected}
              onSelect={({ id }) => setChoice({ day, slotId: id })}
              className="w-full"
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Rezervă</h2>
      <div>
        <p className="font-bold">{formatLongDay(day)}</p>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="mt-1 text-sm font-bold text-principala hover:underline"
        >
          Schimbă data
        </button>
      </div>
      {measured && (
        <p className="text-sm text-text-secundar">
          Durată: {minutesOf(measured)} minute
        </p>
      )}
      {renderSlots()}
      {selected && (
        <div className="flex flex-col gap-3 text-sm">
          <p>
            {facility.name}
            <br />
            {formatLongDay(day)} · {formatTime(selected.startsAt)}–
            {formatTime(selected.endsAt)}
          </p>
          <p className="flex items-center justify-between font-bold">
            Total
            <span className="text-lg text-principala">
              {formatPrice(selected.price)}
            </span>
          </p>
        </div>
      )}
      <LimitText isThisMonth={day.slice(0, 7) === firstDay.slice(0, 7)} />
      <div className="fixed inset-x-0 bottom-[65px] z-10 flex items-center justify-between gap-4 bg-suprafata px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] md:static md:p-0 md:shadow-none">
        <p className="font-bold md:hidden">
          {formatHourlyPrice(facility.pricePerHour)}
        </p>
        <Button
          className="px-10 md:w-full"
          disabled={!selected}
          onClick={() => navigate(`/rezervare/${selected.id}`)}
        >
          Rezervă
        </Button>
      </div>
      {pickerOpen && (
        <Suspense fallback={null}>
          <DatePickerPanel
            value={day}
            firstDay={firstDay}
            facilityId={facility.id}
            onChoose={(chosen) => {
              setChoice({ day: chosen, slotId: null });
              setPickerOpen(false);
            }}
            onClose={closePicker}
          />
        </Suspense>
      )}
    </Card>
  );
}
