import { useState } from 'react';

import { Card } from '../../components/ui';
import SlotButton from './SlotButton';

// Phones show this many slots, then "+N intervale" (Figma).
const PHONE_VISIBLE = 4;

/** "Liber", "Selectat", "Ocupat / închis", as the slot buttons look. */
export function SlotLegend() {
  const item = (className, text) => (
    <span
      className={`flex h-9 flex-1 items-center justify-center rounded-lg text-sm ${className}`}
    >
      {text}
    </span>
  );
  return (
    <div className="flex gap-2" aria-hidden="true">
      {item('bg-suprafata ring-1 ring-bordura', 'Liber')}
      {item('bg-principala font-bold text-white', 'Selectat')}
      {item('bg-gray-100 text-text-secundar', 'Ocupat / închis')}
    </div>
  );
}

/**
 * One facility and its slots for the day. Only free slots can be chosen.
 * @param {{group: {facilityName: string, sportName: string,
 *     slots: Array<Object>}, capacity: ?number, selectedId: ?number,
 *     onSelect: function(Object)}} props
 */
export default function FacilitySlots({
  group,
  capacity,
  selectedId,
  onSelect,
}) {
  const [expanded, setExpanded] = useState(false);
  const hidden = expanded ? 0 : group.slots.length - PHONE_VISIBLE;

  return (
    <Card padding="p-4 md:p-5" className="md:flex md:items-start md:gap-6">
      <div className="md:w-44 md:shrink-0 md:pt-1">
        <h3 className="text-lg font-bold">{group.facilityName}</h3>
        <p className="text-sm text-text-secundar">
          {group.sportName}
          {capacity ? ` · ${capacity} jucători` : ''}
        </p>
      </div>
      {/* Desktop rows always show every slot; only phones collapse them. */}
      <ul className="mt-4 flex flex-wrap gap-2 md:mt-0 md:flex-1">
        {group.slots.map((slot, index) => {
          return (
            <li
              key={slot.id}
              className={
                !expanded && index >= PHONE_VISIBLE ? 'hidden md:block' : ''
              }
            >
              <SlotButton
                slot={slot}
                selected={slot.id === selectedId}
                onSelect={onSelect}
                className="w-[72px] md:w-24"
              />
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-3 text-sm font-bold text-principala hover:underline md:hidden"
        >
          +{hidden} intervale
        </button>
      )}
    </Card>
  );
}
