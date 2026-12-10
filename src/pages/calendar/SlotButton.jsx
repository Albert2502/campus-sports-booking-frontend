import { formatTime } from '../../lib/dates';

const STATE_LABELS = {
  free: 'liber',
  occupied: 'ocupat',
  closed: 'închis',
};

function stateClass(slot, selected) {
  if (selected) {
    return 'bg-principala text-white';
  }
  if (slot.availability === 'free') {
    return 'bg-suprafata text-text ring-1 ring-bordura hover:bg-fundal';
  }
  return 'cursor-not-allowed bg-gray-100 text-text-secundar';
}

/**
 * A slot as a button with its start hour; only a free one can be chosen.
 * @param {{slot: Object, selected: boolean, onSelect: function(Object),
 *     className: string}} props `className` sets the width
 */
export default function SlotButton({ slot, selected, onSelect, className }) {
  const time = formatTime(slot.startsAt);
  return (
    <button
      type="button"
      aria-label={`${time}, ${selected ? 'selectat' : STATE_LABELS[slot.availability]}`}
      aria-pressed={selected}
      disabled={slot.availability !== 'free'}
      onClick={() => onSelect(slot)}
      className={`h-10 rounded-lg text-sm font-bold transition-colors ${className} ${stateClass(slot, selected)}`}
    >
      {time}
    </button>
  );
}
