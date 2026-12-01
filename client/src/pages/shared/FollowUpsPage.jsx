import { useState } from 'react';
import followUpService from '../../services/followUpService';
import useFetch from '../../hooks/useFetch';
import FollowUpCard from '../../components/FollowUpCard';
import { EmptyState, ErrorBox, Loading, PageHeader, Tabs } from '../../components/ui';

const TABS = [
  { value: 'today', label: "Today's" },
  { value: 'overdue', label: 'Overdue' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'missed', label: 'Missed' },
];

// Follow-up list grouped by date rules calculated on the server (not by AI).
export default function FollowUpsPage({ role }) {
  const [bucket, setBucket] = useState(role === 'HEALTH_WORKER' ? 'today' : 'upcoming');
  const { data, loading, error, reload } = useFetch(() => followUpService.list({ bucket }), [bucket]);

  return (
    <>
      <PageHeader
        title="Follow-ups"
        subtitle={role === 'HEALTH_WORKER' ? 'Follow-ups assigned to you' : 'Your follow-up visits'}
      />
      <Tabs tabs={TABS} value={bucket} onChange={setBucket} />
      <ErrorBox message={error} onRetry={reload} />
      {loading && <Loading />}
      {data && data.followUps.length === 0 && <EmptyState title="Nothing here" text="No follow-ups in this group." />}
      <div className="grid gap-3 lg:grid-cols-2">
        {data?.followUps.map((followUp) => (
          <FollowUpCard key={followUp._id} followUp={followUp} canAct={role === 'HEALTH_WORKER'} onChanged={reload} />
        ))}
      </div>
    </>
  );
}
