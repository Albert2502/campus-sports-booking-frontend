import { FieldIcon } from '../../components/icons';
import { Card } from '../../components/ui';
import { dayOf, formatLongDay, formatTime } from '../../lib/dates';
import { formatPrice } from '../../lib/facilities';

function durationText(slot) {
  const minutes = (new Date(slot.endsAt) - new Date(slot.startsAt)) / 60000;
  if (minutes % 60 !== 0) {
    return `${minutes} minute`;
  }
  const hours = minutes / 60;
  return hours === 1 ? '1 oră' : `${hours} ore`;
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt>{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}

/**
 * "Rezervarea ta" of screens 04 and its payment step: the facility, the
 * interval and the total, all from the API.
 * @param {{facility: Object, slot: Object, places: number, total: number,
 *     note: ?string}} props `note`: the line under the total
 */
export default function SummaryCard({ facility, slot, places, total, note }) {
  const image = facility.images[0];
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Rezervarea ta</h2>
      {image ? (
        <img
          src={image.url}
          alt={facility.name}
          className="aspect-[7/3] w-full rounded-xl object-cover"
        />
      ) : (
        <div className="flex aspect-[7/3] w-full items-center justify-center rounded-xl bg-fundal text-principala/40">
          <FieldIcon className="size-10" />
        </div>
      )}
      <div>
        <h3 className="text-lg font-bold">{facility.name}</h3>
        <p className="text-sm text-text-secundar">
          {facility.sport.name} · {places} jucători
        </p>
      </div>
      <div className="text-sm">
        <p>{formatLongDay(dayOf(slot.startsAt))}</p>
        <p>
          {formatTime(slot.startsAt)}–{formatTime(slot.endsAt)}
        </p>
      </div>
      <dl className="flex flex-col gap-3 text-sm">
        <Row label="Preț / oră">{formatPrice(facility.pricePerHour)}</Row>
        <Row label="Durată">{durationText(slot)}</Row>
      </dl>
      <p className="flex items-center justify-between font-bold">
        Total
        <span className="text-2xl text-principala">{formatPrice(total)}</span>
      </p>
      {note && <p className="text-xs text-text-secundar">{note}</p>}
    </Card>
  );
}
