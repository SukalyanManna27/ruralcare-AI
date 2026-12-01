import { useState } from 'react';
import referralService from '../../services/referralService';
import useFetch from '../../hooks/useFetch';
import ReferralCard from '../../components/ReferralCard';
import { EmptyState, ErrorBox, Loading, PageHeader, inputClass } from '../../components/ui';
import { REFERRAL_STATUSES } from '../../utils/constants';
import { humanize } from '../../utils/format';

// One referrals list used by every role. The server decides which referrals each role may see.
export default function ReferralsPage({ role }) {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch(() => referralService.list(status ? { status } : {}), [status]);

  return (
    <>
      <PageHeader
        title="Referrals"
        subtitle={role === 'PATIENT' ? 'Referrals made for you' : 'Track referrals from creation to completion'}
        actions={
          <select value={status} onChange={(event) => setStatus(event.target.value)} className={`${inputClass} w-44`} aria-label="Filter by status">
            <option value="">All statuses</option>
            {REFERRAL_STATUSES.map((value) => (
              <option key={value} value={value}>
                {humanize(value)}
              </option>
            ))}
          </select>
        }
      />
      <ErrorBox message={error} onRetry={reload} />
      {loading && <Loading />}
      {data && data.referrals.length === 0 && <EmptyState title="No referrals found" />}
      <div className="grid gap-3 lg:grid-cols-2">
        {data?.referrals.map((referral) => (
          <ReferralCard key={referral._id} referral={referral} role={role} onChanged={reload} />
        ))}
      </div>
    </>
  );
}
