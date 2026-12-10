import { useQuery } from '@tanstack/react-query';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';

import { errorMessage } from '../api/errors';
import { getFacility } from '../api/facilities';
import { ArrowLeftIcon } from '../components/icons';
import { ErrorState, LoadingState } from '../components/ui';
import BookingCard from './facility/BookingCard';
import FacilityGallery from './facility/FacilityGallery';
import FacilityInfo from './facility/FacilityInfo';

/** Screen 03 Detalii facilitate (Figma), data from GET /facilities/{id}. */
export default function FacilityPage() {
  const { facilityId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const facility = useQuery({
    queryKey: ['facility', facilityId],
    queryFn: () => getFacility(facilityId),
  });

  // "default" is the first page of the visit: there is nothing to go back to.
  function goBack() {
    if (location.key === 'default') {
      navigate('/calendar');
    } else {
      navigate(-1);
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20 md:pb-0">
      <button
        type="button"
        onClick={goBack}
        className="flex items-center gap-2 self-start text-sm font-bold hover:underline"
      >
        <ArrowLeftIcon className="size-4" />
        Înapoi
      </button>
      <h1 className="text-[28px] font-bold md:text-[32px]">
        Detalii facilitate
      </h1>
      {facility.isPending && <LoadingState />}
      {facility.isError && (
        <ErrorState
          text={errorMessage(facility.error)}
          onRetry={() => facility.refetch()}
        />
      )}
      {facility.isSuccess && (
        <div className="flex flex-col gap-6 md:grid md:grid-cols-[1fr_340px] md:items-start md:gap-8">
          <div className="flex min-w-0 flex-col gap-4">
            <FacilityGallery
              name={facility.data.name}
              images={facility.data.images}
            />
            <FacilityInfo facility={facility.data} />
          </div>
          <BookingCard
            facility={facility.data}
            linkedSlotId={searchParams.get('interval')}
          />
        </div>
      )}
    </div>
  );
}
