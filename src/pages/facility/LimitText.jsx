import { useQuery } from '@tanstack/react-query';

import { errorMessage } from '../../api/errors';
import { getRules } from '../../api/rules';
import { useAuth } from '../../auth/AuthContext';
import { formatDate, monthlyLimitText } from '../../lib/format';

/**
 * How many bookings the user may still make, from GET /users/me and
 * GET /rules; a blocked account sees until when instead.
 * @param {{isThisMonth: boolean}} props whether the chosen day is in the
 *     current month
 */
export default function LimitText({ isThisMonth }) {
  const { user } = useAuth();
  const rules = useQuery({ queryKey: ['rules'], queryFn: getRules });

  function text() {
    if (user.status === 'blocked') {
      return user.blockedUntil
        ? `Contul tău e blocat până la ${formatDate(user.blockedUntil)}.`
        : 'Contul tău e blocat.';
    }
    if (rules.isError) {
      return `Nu am putut afla limita lunară: ${errorMessage(rules.error)}`;
    }
    return rules.isSuccess
      ? monthlyLimitText(user, rules.data, isThisMonth)
      : '';
  }

  return <p className="text-sm text-text-secundar">{text()}</p>;
}
