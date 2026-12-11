import { useMutation } from '@tanstack/react-query';

import { cancelBooking } from '../../api/bookings';
import { errorMessage } from '../../api/errors';
import { Button, ErrorState } from '../../components/ui';
import useModalBehavior from '../admin/useModalBehavior';

/**
 * Asks the captain to confirm the cancellation; the API decides whether it
 * is still allowed and its message is shown when it is not.
 * @param {{booking: Object, onClose: function, onCancelled:
 *     function(Object): void}} props `onCancelled` gets the cancelled booking
 */
export default function CancelDialog({ booking, onClose, onCancelled }) {
  useModalBehavior(onClose);
  const cancel = useMutation({
    mutationFn: () => cancelBooking(booking.id),
    onSuccess: onCancelled,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
        aria-describedby="cancel-dialog-text"
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-suprafata p-6 shadow-xl"
      >
        <h2 id="cancel-dialog-title" className="text-xl font-bold">
          Anulezi rezervarea?
        </h2>
        <p id="cancel-dialog-text" className="text-text-secundar">
          Intervalul de la {booking.slot.facilityName} va fi din nou liber
          pentru ceilalți. Nu poți anula această acțiune.
        </p>
        {cancel.isError && <ErrorState text={errorMessage(cancel.error)} />}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Renunță
          </Button>
          <Button
            className="flex-1"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            Anulează rezervarea
          </Button>
        </div>
      </div>
    </div>
  );
}
