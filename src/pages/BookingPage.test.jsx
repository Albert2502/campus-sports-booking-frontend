import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { renderApp } from '../test/render';
import { server } from '../test/server';

const ANA = {
  id: 2,
  fullName: 'Ana Popescu',
  email: 'ana@campus.test',
  role: 'student',
  status: 'active',
  blockedUntil: null,
  bookingsThisMonth: 1,
  monthlyLimit: 1,
  noShowCount: 0,
};
const DAN = {
  ...ANA,
  id: 3,
  fullName: 'Dan Ionescu',
  email: 'dan@campus.test',
};

const BOOKING = {
  id: 7,
  slot: {
    id: 107,
    facilityId: 1,
    facilityName: 'Teren de fotbal A',
    sportName: 'Fotbal',
    startsAt: '2026-10-24T15:00:00.000Z',
    endsAt: '2026-10-24T16:00:00.000Z',
    availability: 'occupied',
    price: 120,
  },
  captain: { id: 2, fullName: 'Ana Popescu' },
  status: 'confirmed',
  totalPlaces: 6,
  isOpenMatch: false,
  amountDue: 120,
  freeCancelUntil: '2026-10-24T11:00:00.000Z',
  cancelledAt: null,
  cancelReason: null,
  facility: { id: 1, name: 'Teren de fotbal A' },
  participants: [
    {
      user: { id: 2, fullName: 'Ana Popescu' },
      status: 'joined',
      isCaptain: true,
    },
    {
      user: { id: 3, fullName: 'Dan Ionescu' },
      status: 'invited',
      isCaptain: false,
    },
  ],
  payments: [],
};

let cancelRequests;

// Two days before the booking, so its free-cancellation deadline is ahead.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-22T10:00:00Z'));
});
afterEach(() => vi.useRealTimers());

function setup({ me = ANA, booking = BOOKING, cancel } = {}) {
  cancelRequests = 0;
  server.use(
    http.get('/api/v1/users/me', () => HttpResponse.json(me)),
    http.get('/api/v1/bookings/7', () => HttpResponse.json(booking)),
    http.post('/api/v1/bookings/7/cancel', () => {
      cancelRequests += 1;
      return cancel();
    }),
  );
  renderApp({ route: '/rezervari/7', token: 'token' });
}

const cancelButton = () =>
  screen.findByRole('button', { name: 'Anulează rezervarea' });

describe('screen 05 Rezervare confirmată', () => {
  test('shows the booking details and its participants', async () => {
    setup();
    expect(
      await screen.findByRole('heading', { name: 'Rezervare confirmată' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Teren de fotbal A')).toBeInTheDocument();
    expect(screen.getByText('Sâmbătă, 24 octombrie 2026')).toBeInTheDocument();
    expect(screen.getByText('18:00–19:00')).toBeInTheDocument();
    expect(screen.getByText('Fotbal · 6 jucători')).toBeInTheDocument();
    expect(screen.getByText('120 lei')).toBeInTheDocument();
    expect(screen.getByText('Confirmată')).toBeInTheDocument();
    expect(screen.getByText('Ana Popescu (căpitan)')).toBeInTheDocument();
    expect(screen.getByText('Dan Ionescu')).toBeInTheDocument();
    expect(screen.getByText('Invitat')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Rezervările mele' }),
    ).toHaveAttribute('href', '/rezervari');
  });

  test('shows the free-cancellation deadline the API sends', async () => {
    setup();
    expect(
      await screen.findByText(
        'Poți anula gratuit până la 24 octombrie 2026, 14:00.',
      ),
    ).toBeInTheDocument();
  });

  test('says so when the deadline has passed', async () => {
    vi.setSystemTime(new Date('2026-10-24T12:00:00Z'));
    setup();
    expect(
      await screen.findByText(
        'Anularea gratuită a fost posibilă până la 24 octombrie 2026, 14:00.',
      ),
    ).toBeInTheDocument();
  });

  test('the captain can cancel; the QR placeholder is shown to them', async () => {
    setup();
    expect(await cancelButton()).toBeInTheDocument();
    expect(
      screen.getByText('Codul QR de acces nu este disponibil încă.'),
    ).toBeInTheDocument();
  });

  test('a player who is not the captain sees no cancel button and no QR', async () => {
    setup({ me: DAN });
    await screen.findByRole('heading', { name: 'Rezervare confirmată' });
    expect(
      screen.queryByRole('button', { name: 'Anulează rezervarea' }),
    ).toBeNull();
    expect(screen.queryByText(/Codul QR/)).toBeNull();
  });

  test('cancelling asks first, then shows the Anulată state', async () => {
    setup({
      cancel: () =>
        HttpResponse.json({
          ...BOOKING,
          status: 'cancelled',
          freeCancelUntil: null,
          cancelledAt: '2026-10-20T10:00:00.000Z',
        }),
    });
    await userEvent.click(await cancelButton());
    const dialog = screen.getByRole('alertdialog');
    expect(cancelRequests).toBe(0);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Anulează rezervarea' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Rezervare anulată' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Anulată')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Anulează rezervarea' }),
    ).toBeNull();
    expect(cancelRequests).toBe(1);
  });

  test('Renunță closes the dialog without cancelling', async () => {
    setup();
    await userEvent.click(await cancelButton());
    await userEvent.click(screen.getByRole('button', { name: 'Renunță' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(cancelRequests).toBe(0);
  });

  test.each([
    [
      'CANCEL_WINDOW_PASSED',
      422,
      'Rezervarea se putea anula gratuit până la 24 octombrie 2026, 14:00.',
    ],
    ['ALREADY_CANCELLED', 409, 'Rezervarea este deja anulată.'],
  ])('shows the API message for %s', async (code, status, message) => {
    setup({
      cancel: () => HttpResponse.json({ code, message }, { status }),
    });
    await userEvent.click(await cancelButton());
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Anulează rezervarea',
      }),
    );
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(message);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  test('shows the error when the booking cannot be read', async () => {
    server.use(
      http.get('/api/v1/users/me', () => HttpResponse.json(ANA)),
      http.get('/api/v1/bookings/7', () =>
        HttpResponse.json({ code: 'FORBIDDEN', message: 'x' }, { status: 403 }),
      ),
    );
    renderApp({ route: '/rezervari/7', token: 'token' });
    expect(
      await screen.findByText('Nu ai acces la această pagină.'),
    ).toBeInTheDocument();
  });
});

describe('pending booking', () => {
  test('the captain sees the Plătește link', async () => {
    setup({ booking: { ...BOOKING, status: 'pending' } });
    expect(
      await screen.findByRole('link', { name: 'Plătește' }),
    ).toHaveAttribute('href', '/rezervari/7/plata');
  });

  test('a player who is not the captain does not', async () => {
    setup({ me: DAN, booking: { ...BOOKING, status: 'pending' } });
    await screen.findByRole('heading', { name: 'Rezervare în așteptare' });
    expect(screen.queryByRole('link', { name: 'Plătește' })).toBeNull();
  });
});
