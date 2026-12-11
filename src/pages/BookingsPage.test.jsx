import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, test } from 'vitest';

import { renderApp } from '../test/render';
import { server } from '../test/server';

const STUDENT = {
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

function booking(id, name, startsAt, status = 'confirmed', more = {}) {
  return {
    id,
    slot: {
      id: id + 100,
      facilityId: 1,
      facilityName: name,
      sportName: 'Fotbal',
      startsAt,
      endsAt: new Date(Date.parse(startsAt) + 60 * 60 * 1000).toISOString(),
      availability: 'occupied',
      price: 120,
    },
    captain: { id: 2, fullName: 'Ana Popescu' },
    status,
    totalPlaces: 6,
    isOpenMatch: false,
    amountDue: 120,
    createdAt: '2026-10-01T10:00:00.000Z',
    ...more,
  };
}

const UPCOMING = booking(1, 'Teren de fotbal A', '2026-10-24T15:00:00.000Z');
const PAST = booking(2, 'Sala de tenis', '2026-09-01T15:00:00.000Z', 'no_show');
const CANCELLED = booking(
  3,
  'Sala de baschet',
  '2026-09-02T15:00:00.000Z',
  'cancelled',
);

let requests;

function answerBookings(handler) {
  server.use(
    http.get('/api/v1/bookings', ({ request }) => {
      const params = Object.fromEntries(new URL(request.url).searchParams);
      requests.push(params);
      return handler(params);
    }),
  );
}

const page = (items, total = items.length, pageNumber = 1) =>
  HttpResponse.json({
    items,
    meta: { page: pageNumber, pageSize: 10, total },
  });

beforeEach(() => {
  requests = [];
  server.use(http.get('/api/v1/users/me', () => HttpResponse.json(STUDENT)));
});

const open = () => renderApp({ route: '/rezervari', token: 'token' });
const table = () => screen.findByRole('table', { name: 'Rezervări' });

describe('screen 06 Rezervările mele', () => {
  test('lists the upcoming bookings first, as cards and as a table', async () => {
    answerBookings(() => page([UPCOMING]));
    server.use(
      http.get('/api/v1/bookings/1', () =>
        HttpResponse.json({ ...UPCOMING, facility: {}, participants: [] }),
      ),
    );
    open();
    const rows = within(await table()).getAllByRole('row');
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getByText('Teren de fotbal A')).toBeInTheDocument();
    expect(within(rows[1]).getByText('24 octombrie 2026 · 18:00–19:00'));
    expect(within(rows[1]).getByText('120 lei')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Confirmată')).toBeInTheDocument();
    const cards = within(screen.getByRole('list', { name: 'Rezervări' }));
    expect(cards.getByText('Fotbal · 6 jucători · 120 lei')).toBeVisible();
    expect(requests[0]).toMatchObject({ scope: 'upcoming', page: '1' });
  });

  test('the Istoric tab asks for the past bookings and labels their status', async () => {
    answerBookings(({ scope }) =>
      page(scope === 'past' ? [PAST, CANCELLED] : [UPCOMING]),
    );
    open();
    await table();
    await userEvent.click(screen.getByRole('tab', { name: 'Istoric' }));
    const body = within(
      await screen
        .findByText('Sala de tenis', {
          selector: 'th',
        })
        .then((cell) => cell.closest('table')),
    );
    expect(body.getByText('Neprezentare')).toBeInTheDocument();
    expect(body.getByText('Anulată')).toBeInTheDocument();
    expect(requests.at(-1)).toMatchObject({ scope: 'past', page: '1' });
    expect(screen.getByRole('tab', { name: 'Istoric' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('shows an empty message', async () => {
    answerBookings(() => page([]));
    open();
    expect(
      await screen.findByText('Nu ai rezervări viitoare.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Istoric' }));
    expect(
      await screen.findByText('Nu ai rezervări în istoric.'),
    ).toBeInTheDocument();
  });

  test('shows the server error and retries', async () => {
    let fail = true;
    answerBookings(() =>
      fail
        ? HttpResponse.json(
            { code: 'INTERNAL_ERROR', message: 'x' },
            { status: 500 },
          )
        : page([UPCOMING]),
    );
    open();
    expect(
      await screen.findByText('A apărut o eroare pe server. Încearcă din nou.'),
    ).toBeInTheDocument();
    fail = false;
    await userEvent.click(
      screen.getByRole('button', { name: 'Încearcă din nou' }),
    );
    expect(await table()).toBeInTheDocument();
  });

  test('pages through the list when the total exceeds a page', async () => {
    answerBookings(({ page: requested }) =>
      requested === '2' ? page([PAST], 11, 2) : page([UPCOMING], 11, 1),
    );
    open();
    expect(await screen.findByText('Pagina 1 din 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Înapoi' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Înainte' }));
    expect(await screen.findByText('Pagina 2 din 2')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Înainte' })).toBeDisabled(),
    );
    expect(requests.at(-1)).toMatchObject({ scope: 'upcoming', page: '2' });
  });

  test('has no pagination for a single page', async () => {
    answerBookings(() => page([UPCOMING]));
    open();
    await table();
    expect(screen.queryByRole('navigation', { name: 'Paginare' })).toBeNull();
  });

  test('Detalii opens the booking', async () => {
    answerBookings(() => page([UPCOMING]));
    server.use(
      http.get('/api/v1/bookings/1', () =>
        HttpResponse.json({ ...UPCOMING, facility: {}, participants: [] }),
      ),
    );
    open();
    const row = within(await table()).getAllByRole('row')[1];
    await userEvent.click(
      within(row).getByRole('link', { name: 'Detalii Teren de fotbal A' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Rezervare confirmată' }),
    ).toBeInTheDocument();
  });
});
