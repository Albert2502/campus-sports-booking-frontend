import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { getBookings } from '../api/bookings';
import { errorMessage } from '../api/errors';
import { Button, ErrorState, LoadingState } from '../components/ui';
import BookingList from './bookings/BookingList';

const PAGE_SIZE = 10;

const TABS = [
  { scope: 'upcoming', label: 'Viitoare', empty: 'Nu ai rezervări viitoare.' },
  { scope: 'past', label: 'Istoric', empty: 'Nu ai rezervări în istoric.' },
];

/** Screen 06 Rezervările mele (Figma), data from GET /bookings. */
export default function BookingsPage() {
  const [scope, setScope] = useState('upcoming');
  const [page, setPage] = useState(1);
  const tab = TABS.find((item) => item.scope === scope);

  const bookings = useQuery({
    queryKey: ['bookings', scope, page],
    queryFn: () => getBookings({ scope, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  function chooseTab(next) {
    setScope(next);
    setPage(1);
  }

  function renderContent() {
    if (bookings.isPending) {
      return <LoadingState />;
    }
    if (bookings.isError) {
      return (
        <ErrorState
          text={errorMessage(bookings.error)}
          onRetry={() => bookings.refetch()}
        />
      );
    }
    const { items, meta } = bookings.data;
    if (items.length === 0 && meta.total === 0) {
      return <p className="py-6 text-text-secundar">{tab.empty}</p>;
    }
    const pages = Math.max(Math.ceil(meta.total / meta.pageSize), 1);
    return (
      <>
        <p className="font-bold">
          {tab.label} · {meta.total}{' '}
          {meta.total === 1 ? 'rezervare' : 'rezervări'}
        </p>
        <BookingList bookings={items} />
        {pages > 1 && (
          <nav
            className="flex items-center justify-between gap-3"
            aria-label="Paginare"
          >
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Înapoi
            </Button>
            <p className="text-sm">
              Pagina {page} din {pages}
            </p>
            <Button
              variant="outline"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Înainte
            </Button>
          </nav>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <h1 className="text-[28px] font-bold md:text-[32px]">Rezervările mele</h1>
      <div
        role="tablist"
        aria-label="Rezervări"
        className="flex gap-1 self-start rounded-xl bg-gray-200/70 p-1"
      >
        {TABS.map((item) => (
          <button
            key={item.scope}
            type="button"
            role="tab"
            aria-selected={item.scope === scope}
            onClick={() => chooseTab(item.scope)}
            className={`h-10 rounded-lg px-8 text-sm font-bold ${
              item.scope === scope
                ? 'bg-principala text-white'
                : 'text-text-secundar hover:text-text'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {renderContent()}
    </div>
  );
}
