import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { renderApp } from '../test/render';
import { server } from '../test/server';
// Loaded lazily by the screen; importing it here first keeps that first load
// out of the tests' time limits.
import './calendar/DatePickerPanel';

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

const RULES = {
  monthlyBookingLimit: 1,
  limitAppliesToTeachers: false,
  freeCancelHours: 4,
  checkinMinutesBefore: 10,
  sanctionAfterIncidents: 2,
  banMonths: 6,
  unbanFineAmount: 100,
};

const FACILITY = {
  id: 1,
  name: 'Teren fotbal sintetic',
  sport: { id: 1, name: 'Fotbal' },
  location: 'Campus Nord',
  capacity: 14,
  description: 'Gazon de ultimă generație.',
  pricePerHour: 60,
  hours: null,
  minBookingMinutes: 60,
  amenities: ['vestiare', 'nocturna'],
  status: 'active',
  maintenanceNote: null,
  images: [
    { id: 11, url: '/uploads/a.jpg', position: 1 },
    { id: 12, url: '/uploads/b.jpg', position: 2 },
  ],
};

// The tests run on Tuesday 10 November 2026, 12:00 in Romania (UTC+2).
function slot(id, startsAt, availability = 'free', more = {}) {
  return {
    id,
    facilityId: 1,
    facilityName: FACILITY.name,
    sportName: 'Fotbal',
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 60 * 60 * 1000).toISOString(),
    availability,
    price: 60,
    auctionClosesAt: null,
    ...more,
  };
}

const STARTED = slot(1, '2026-11-10T08:00:00.000Z');
const FREE = slot(2, '2026-11-10T14:00:00.000Z');
const OCCUPIED = slot(3, '2026-11-10T15:00:00.000Z', 'occupied');
const TOMORROW = slot(4, '2026-11-11T16:00:00.000Z');
const SLOTS = [STARTED, FREE, OCCUPIED, TOMORROW];

let dayRequests;
let rangeRequests;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-10T10:00:00Z'));
  dayRequests = [];
  rangeRequests = [];
  server.use(
    http.get('/api/v1/users/me', () => HttpResponse.json(STUDENT)),
    http.get('/api/v1/rules', () => HttpResponse.json(RULES)),
    http.get('/api/v1/facilities/1', () => HttpResponse.json(FACILITY)),
    http.get('/api/v1/slots', ({ request }) => {
      const params = Object.fromEntries(new URL(request.url).searchParams);
      if (!params.date) {
        rangeRequests.push(params);
        return HttpResponse.json([]);
      }
      dayRequests.push(params);
      return HttpResponse.json(
        SLOTS.filter((item) => item.startsAt.startsWith(params.date)),
      );
    }),
    http.get('/api/v1/slots/:id', ({ params }) => {
      const found = SLOTS.find((item) => item.id === Number(params.id));
      return found
        ? HttpResponse.json(found)
        : HttpResponse.json(
            { code: 'NOT_FOUND', message: 'x' },
            { status: 404 },
          );
    }),
  );
});
afterEach(() => vi.useRealTimers());

const answerMe = (changes) =>
  server.use(
    http.get('/api/v1/users/me', () =>
      HttpResponse.json({ ...STUDENT, ...changes }),
    ),
  );
const answerRules = (changes) =>
  server.use(
    http.get('/api/v1/rules', () =>
      HttpResponse.json({ ...RULES, ...changes }),
    ),
  );
const answerFacility = (changes) =>
  server.use(
    http.get('/api/v1/facilities/1', () =>
      HttpResponse.json({ ...FACILITY, ...changes }),
    ),
  );

const open = (query = '') =>
  renderApp({ route: `/facilitati/1${query}`, token: 'token' });
const slotButton = (name) => screen.findByRole('button', { name });
const bookButton = () => screen.findByRole('button', { name: 'Rezervă' });

describe('screen 03 Detalii facilitate: the facility', () => {
  test('shows the details', async () => {
    open();
    expect(
      await screen.findByRole('heading', { name: 'Teren fotbal sintetic' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Sport: Fotbal · Capacitate: 14 jucători'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('60 lei / oră')).not.toHaveLength(0);
    expect(screen.getByText('Gazon de ultimă generație.')).toBeInTheDocument();
    expect(screen.getByText('Campus Nord')).toBeInTheDocument();
    expect(screen.getByText('Fără restricție')).toBeInTheDocument();
    const amenities = within(screen.getByRole('list', { name: 'Dotări' }));
    expect(
      amenities.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual(['Vestiare', 'Nocturnă']);
  });

  test('a thumbnail shows its picture large', async () => {
    const user = userEvent.setup();
    open();
    const large = await screen.findByRole('img', { name: FACILITY.name });
    expect(large).toHaveAttribute('src', '/uploads/a.jpg');
    await user.click(screen.getByRole('button', { name: 'Imaginea 2' }));
    expect(large).toHaveAttribute('src', '/uploads/b.jpg');
  });

  test('works without pictures, and says why it is in maintenance', async () => {
    answerFacility({
      images: [],
      status: 'maintenance',
      maintenanceNote: 'Se schimbă gazonul',
    });
    open();
    expect(await screen.findByText(/Se schimbă gazonul/)).toHaveTextContent(
      'În mentenanță: Se schimbă gazonul',
    );
    expect(screen.queryByRole('img', { name: FACILITY.name })).toBeNull();
  });

  test('an unknown facility shows the error, and Înapoi the calendar', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/v1/facilities/1', () =>
        HttpResponse.json({ code: 'NOT_FOUND', message: 'x' }, { status: 404 }),
      ),
      http.get('/api/v1/sports', () => HttpResponse.json([])),
      http.get('/api/v1/facilities', () => HttpResponse.json([])),
    );
    open();
    expect(
      await screen.findByText('Nu am găsit ce ai căutat.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Înapoi' }));
    expect(
      await screen.findByRole('heading', { name: 'Calendar și filtre' }),
    ).toBeInTheDocument();
  });
});

describe('screen 03 Detalii facilitate: choosing a slot', () => {
  test("shows today's slots that have not started", async () => {
    open();
    expect(await slotButton('16:00, liber')).toBeEnabled();
    expect(await slotButton('17:00, ocupat')).toBeDisabled();
    expect(screen.queryByRole('button', { name: /^10:00/ })).toBeNull();
    expect(screen.getByText('Marți, 10 noiembrie 2026')).toBeInTheDocument();
    expect(dayRequests).toEqual([{ date: '2026-11-10', facilityId: '1' }]);
  });

  test('Rezervă is inactive until a free slot is chosen, then goes on', async () => {
    const user = userEvent.setup();
    open();
    await slotButton('16:00, liber');
    expect(await bookButton()).toBeDisabled();
    expect(screen.queryByText('Total')).toBeNull();

    await user.click(await slotButton('16:00, liber'));
    expect(await slotButton('16:00, selectat')).toBeInTheDocument();
    expect(
      screen.getByText(/Marți, 10 noiembrie 2026 · 16:00–17:00/),
    ).toBeInTheDocument();
    expect(screen.getByText('Total')).toHaveTextContent('60 lei');
    expect(screen.getByText('Durată: 60 minute')).toBeInTheDocument();

    expect(await bookButton()).toBeEnabled();
    await user.click(await bookButton());
    expect(
      await screen.findByRole('heading', { name: 'Sumar și plată' }),
    ).toBeInTheDocument();
  });

  test('the slot from screen 02 comes selected, on its day', async () => {
    open('?interval=4');
    expect(await slotButton('18:00, selectat')).toBeInTheDocument();
    expect(await bookButton()).toBeEnabled();
    expect(dayRequests).toEqual([{ date: '2026-11-11', facilityId: '1' }]);
  });

  test('a linked slot that is taken, unknown or of another facility is not selected', async () => {
    for (const query of ['?interval=3', '?interval=99']) {
      const { unmount } = open(query);
      expect(await slotButton('16:00, liber')).toBeInTheDocument();
      expect(await bookButton()).toBeDisabled();
      unmount();
    }
    server.use(
      http.get('/api/v1/slots/4', () =>
        HttpResponse.json({ ...TOMORROW, facilityId: 2 }),
      ),
    );
    open('?interval=4');
    expect(await slotButton('16:00, liber')).toBeInTheDocument();
    expect(await bookButton()).toBeDisabled();
  });

  test('another day drops the choice and loads its slots', async () => {
    const user = userEvent.setup();
    open('?interval=2');
    await slotButton('16:00, selectat');

    await user.click(screen.getByRole('button', { name: 'Schimbă data' }));
    const panel = await screen.findByRole('dialog', { name: 'Alege data' });
    // The dots are this facility's free days.
    await waitFor(() => expect(rangeRequests.at(-1).facilityId).toBe('1'));
    await user.click(
      within(panel).getByRole('button', { name: /11 noiembrie/ }),
    );
    await user.click(within(panel).getByRole('button', { name: 'Alege data' }));

    expect(await slotButton('18:00, liber')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await bookButton()).toBeDisabled();
    expect(dayRequests.at(-1)).toEqual({ date: '2026-11-11', facilityId: '1' });
  });

  test('says when the day has no slots', async () => {
    server.use(http.get('/api/v1/slots', () => HttpResponse.json([])));
    open();
    expect(
      await screen.findByText('Nu există intervale pentru ziua aleasă.'),
    ).toBeInTheDocument();
    expect(await bookButton()).toBeDisabled();
  });

  test('shows the server error for the slots and retries', async () => {
    const user = userEvent.setup();
    let fail = true;
    server.use(
      http.get('/api/v1/slots', () =>
        fail
          ? HttpResponse.json(
              { code: 'INTERNAL_ERROR', message: 'x' },
              { status: 500 },
            )
          : HttpResponse.json([FREE]),
      ),
    );
    open();
    expect(
      await screen.findByText('A apărut o eroare pe server. Încearcă din nou.'),
    ).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Încearcă din nou' }));
    expect(await slotButton('16:00, liber')).toBeInTheDocument();
  });
});

describe('screen 03 Detalii facilitate: the limit text', () => {
  test('counts what is left, with the limit of the rules', async () => {
    answerMe({ bookingsThisMonth: 1 });
    answerRules({ monthlyBookingLimit: 3 });
    open();
    expect(
      await screen.findByText('Ți-au rămas 2 rezervări luna aceasta.'),
    ).toBeInTheDocument();
  });

  test('says when the limit is reached', async () => {
    answerMe({ bookingsThisMonth: 1 });
    open();
    expect(
      await screen.findByText('Ai atins limita de o rezervare pe lună.'),
    ).toBeInTheDocument();
  });

  test('a day of another month shows only the limit', async () => {
    answerMe({ bookingsThisMonth: 1 });
    server.use(
      http.get('/api/v1/slots/4', () =>
        HttpResponse.json(slot(4, '2026-12-02T16:00:00.000Z')),
      ),
    );
    open('?interval=4');
    expect(
      await screen.findByText('Poți face cel mult o rezervare pe lună.'),
    ).toBeInTheDocument();
  });

  test('a teacher without a limit', async () => {
    answerMe({ role: 'teacher', monthlyLimit: null });
    open();
    expect(
      await screen.findByText('Nu ai o limită lunară de rezervări.'),
    ).toBeInTheDocument();
  });

  test('a blocked account sees until when', async () => {
    answerMe({ status: 'blocked', blockedUntil: '2027-05-20T10:00:00Z' });
    open();
    expect(
      await screen.findByText('Contul tău e blocat până la 20 mai 2027.'),
    ).toBeInTheDocument();
  });

  test('says when the rules cannot be read', async () => {
    server.use(
      http.get('/api/v1/rules', () =>
        HttpResponse.json(
          { code: 'INTERNAL_ERROR', message: 'x' },
          { status: 500 },
        ),
      ),
    );
    open();
    expect(
      await screen.findByText(/Nu am putut afla limita lunară/),
    ).toBeInTheDocument();
  });
});
