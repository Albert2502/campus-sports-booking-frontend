import { CheckIcon } from '../../components/icons';
import {
  AMENITIES,
  formatHourlyPrice,
  programText,
  STATUS_LABELS,
} from '../../lib/facilities';

/**
 * The name, sport, price, amenities and the other details of a facility.
 * @param {{facility: Object}} props
 */
export default function FacilityInfo({ facility }) {
  const amenities = AMENITIES.filter(({ value }) =>
    facility.amenities.includes(value),
  );
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[22px] leading-tight font-bold">{facility.name}</h2>
      <p className="text-sm text-text-secundar">
        Sport: {facility.sport.name} · Capacitate: {facility.capacity} jucători
      </p>
      <p className="text-lg font-bold text-principala">
        {formatHourlyPrice(facility.pricePerHour)}
      </p>
      {facility.status !== 'active' && (
        <p className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-900 ring-1 ring-orange-200">
          <span className="font-bold">{STATUS_LABELS[facility.status]}</span>
          {facility.maintenanceNote && `: ${facility.maintenanceNote}`}
        </p>
      )}
      {amenities.length > 0 && (
        <ul className="flex flex-wrap gap-x-8 gap-y-3" aria-label="Dotări">
          {amenities.map(({ value, label }) => (
            <li key={value} className="flex flex-col gap-1 text-sm">
              <CheckIcon className="size-5 text-principala" />
              {label}
            </li>
          ))}
        </ul>
      )}
      {facility.description && (
        <p className="text-sm">{facility.description}</p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {facility.location && (
          <>
            <dt className="font-bold">Locație</dt>
            <dd>{facility.location}</dd>
          </>
        )}
        <dt className="font-bold">Program</dt>
        <dd>{programText(facility.hours)}</dd>
      </dl>
    </div>
  );
}
