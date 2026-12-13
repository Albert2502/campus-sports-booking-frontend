import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, test } from 'vitest';

import { renderApp } from '../test/render';
import { server } from '../test/server';

const ANA = {
  id: 2,
  fullName: 'Ana Popescu',
  email: 'ana@campus.test',
  role: 'student',
  status: 'active',
  blockedUntil: null,
  bookingsThisMonth: 0,
  monthlyLimit: 1,
  noShowCount: 0,
};

const FACILITY = {
  id: 1,
  name: 'Teren de fotbal A',
  sport: { id: 1, name: 'Fotbal' },
  location: 'Campus Nord',
  capacity: 6,
  description: null,
  pricePerHour: 120,
  hours: null,
  minBookingMinutes: 60,
  amenities: [],
  status: 'active',
  maintenanceNote: null,
  images: [{ id: 11, url: '/uploads/a.jpg', position: 1 }],
};

const SLOT = {
  id: 107,
  facilityId: 1,
  facilityName: 'Teren de fotbal A',
  sportName: 'Fotbal',
  startsAt: '2026-10-24T15:00:00.000Z',
  endsAt: '2026-10-24T16:00:00.000Z',
  availability: 'free',
  price: 120,
};

const BOOKING = {
  id: 7,
  slot: { ...SLOT, availability: 'occupied' },
  captain: { id: 2, fullName: 'Ana Popescu' },
  status: 'pending',
  totalPlaces: 6,
  isOpenMatch: false,
  amountDue: 120,
  holdExpiresAt: '2026-10-24T09:05:00.000Z',
  freeCancelUntil: '2026-10-24T11:00:00.000Z',
  cancelledAt: null,
  cancelReason: null,
  facility: { id: 1, name: 'Teren de fotbal A' },
  participants: [],
  payments: [],
};

const DECLINED = {
  code: 'PAYMENT_DECLINED',
  message:
    'Plata a fost refuzată. Poți încerca din nou sau poți anula rezervarea.',
};

let tokens;
let cancelRequests;

function setup({ slot = SLOT, booking = BOOKING, create, pay } = {}) {
  tokens = [];
  cancelRequests = 0;
  server.use(
    http.get('/api/v1/users/me', () => HttpResponse.json(ANA)),
    http.get('/api/v1/slots/107', () => HttpResponse.json(slot)),
    http.get('/api/v1/facilities/1', () => HttpResponse.json(FACILITY)),
    http.get('/api/v1/bookings/7', () => HttpResponse.json(booking)),
    http.post('/api/v1/bookings', () => create()),
    http.post('/api/v1/bookings/7/payments', async ({ request }) => {
      const body = await request.json();
      tokens.push(body.providerToken);
      return pay(tokens.length);
    }),
    http.post('/api/v1/bookings/7/cancel', () => {
      cancelRequests += 1;
      return HttpResponse.json({ ...BOOKING, status: 'cancelled' });
    }),
    http.get('/api/v1/rules', () =>
      HttpResponse.json({ monthlyBookingLimit: 1 }),
    ),
    http.get('/api/v1/slots', () => HttpResponse.json([])),
  );
}

const ACCEPTED = () =>
  HttpResponse.json(
    {
      payment: {
        id: 3,
        amount: 120,
        status: 'accepted',
        providerRef: 'sim_abc',
      },
      booking: { ...BOOKING, status: 'confirmed' },
    },
    { status: 201 },
  );

beforeEach(() => localStorage.clear());

describe('screen 04 Sumar și plată', () => {
  function open(options) {
    setup(options);
    renderApp({ route: '/rezervare/107', token: 'token' });
  }

  test('shows the summary from the API', async () => {
    open({ create: () => HttpResponse.json({}) });
    expect(
      await screen.findByRole('heading', { name: 'Sumar și plată' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Teren de fotbal A')).toBeInTheDocument();
    expect(screen.getByText('Fotbal · 6 jucători')).toBeInTheDocument();
    expect(screen.getByText('18:00–19:00')).toBeInTheDocument();
    expect(screen.getByText('1 oră')).toBeInTheDocument();
    expect(screen.getAllByText('120 lei').length).toBeGreaterThan(1);
    expect(screen.getByText('Pasul 2 din 3')).toBeInTheDocument();
  });

  test('a pending booking leads to the payment page', async () => {
    open({
      create: () => HttpResponse.json(BOOKING, { status: 201 }),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirmă rezervarea' }),
    );
    expect(
      await screen.findByText('Procesator de plăți (simulat)'),
    ).toBeInTheDocument();
  });

  test('a free slot is confirmed at once and screen 05 shows the notice', async () => {
    const booking = {
      ...BOOKING,
      status: 'confirmed',
      amountDue: 0,
      holdExpiresAt: null,
    };
    open({
      slot: { ...SLOT, price: 0 },
      create: () => HttpResponse.json(booking, { status: 201 }),
    });
    server.use(
      http.get('/api/v1/bookings/:bookingId', () => HttpResponse.json(booking)),
    );
    expect(
      await screen.findByText(/nu trebuie să plătești nimic/),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Confirmă rezervarea' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Rezervare confirmată' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Rezervarea a fost confirmată.'),
    ).toBeInTheDocument();
  });

  test('SLOT_TAKEN shows the message and a link back to the facility', async () => {
    open({
      create: () =>
        HttpResponse.json(
          { code: 'SLOT_TAKEN', message: 'Intervalul a fost rezervat deja.' },
          { status: 409 },
        ),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirmă rezervarea' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Intervalul a fost rezervat deja.',
    );
    expect(
      screen.getByRole('link', { name: 'Alege alt interval' }),
    ).toHaveAttribute('href', '/facilitati/1');
  });

  test('an unknown slot shows an error and a link to the calendar', async () => {
    setup();
    server.use(
      http.get('/api/v1/slots/107', () =>
        HttpResponse.json({ code: 'NOT_FOUND', message: 'x' }, { status: 404 }),
      ),
    );
    renderApp({ route: '/rezervare/107', token: 'token' });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Înapoi la calendar' }),
    ).toHaveAttribute('href', '/calendar');
  });
});

describe('payment page', () => {
  function open(options) {
    setup(options);
    renderApp({ route: '/rezervari/7/plata', token: 'token' });
  }

  test('shows the amount, the hold deadline and the simulated processor', async () => {
    open({ pay: ACCEPTED });
    expect(
      await screen.findByRole('button', { name: 'Plătește 120 lei' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Intervalul e reținut până la 12:05.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Nu se introduc date de card/)).toBeInTheDocument();
  });

  test('an accepted payment shows the success state', async () => {
    open({ pay: ACCEPTED });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Plătește 120 lei' }),
    );
    expect(
      await screen.findByText('Plata a fost acceptată'),
    ).toBeInTheDocument();
    expect(screen.getByText(/sim_abc/)).toBeInTheDocument();
    expect(
      screen.getByText('Rezervarea ta este confirmată.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Vezi rezervarea' }),
    ).toHaveAttribute('href', '/rezervari/7');
    expect(screen.getByText('Pasul 3 din 3')).toBeInTheDocument();
    expect(tokens).toEqual(['tok_test_visa']);
  });

  test('a declined payment can be retried and then accepted', async () => {
    open({
      pay: (n) =>
        n === 1 ? HttpResponse.json(DECLINED, { status: 402 }) : ACCEPTED(),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Simulează plată refuzată' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      DECLINED.message,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Încearcă din nou' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Plătește 120 lei' }),
    );
    expect(
      await screen.findByText('Plata a fost acceptată'),
    ).toBeInTheDocument();
    expect(tokens).toEqual(['tok_test_decline', 'tok_test_visa']);
  });

  test('cancelling after a decline goes to the facility page', async () => {
    open({ pay: () => HttpResponse.json(DECLINED, { status: 402 }) });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Simulează plată refuzată' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Anulează rezervarea' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Detalii facilitate' }),
    ).toBeInTheDocument();
    expect(cancelRequests).toBe(1);
  });

  test('an already confirmed booking says it is paid', async () => {
    open({ booking: { ...BOOKING, status: 'confirmed' } });
    expect(
      await screen.findByText('Rezervarea este deja plătită.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Vezi rezervarea' }),
    ).toHaveAttribute('href', '/rezervari/7');
    expect(screen.queryByRole('button', { name: /Plătește/ })).toBeNull();
  });

  test('a released booking is no longer active', async () => {
    open({ booking: { ...BOOKING, status: 'released' } });
    expect(
      await screen.findByText('Rezervarea nu mai este activă.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Alege alt interval' }),
    ).toHaveAttribute('href', '/facilitati/1');
  });

  test('ALREADY_PAID from the API switches to the paid state', async () => {
    open({
      pay: () =>
        HttpResponse.json(
          { code: 'ALREADY_PAID', message: 'x' },
          { status: 409 },
        ),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Plătește 120 lei' }),
    );
    expect(
      await screen.findByText('Rezervarea este deja plătită.'),
    ).toBeInTheDocument();
  });
});
