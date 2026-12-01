import { Link } from 'react-router-dom';
import dashboardService from '../../services/dashboardService';
import useFetch from '../../hooks/useFetch';
import ConsultationCard from '../../components/ConsultationCard';
import FollowUpCard from '../../components/FollowUpCard';
import ReferralCard from '../../components/ReferralCard';
import { Card, EmptyState, ErrorBox, Loading, PageHeader, StatCard } from '../../components/ui';

export default function DoctorDashboard() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.doctor(), []);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader title="Dashboard" />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Today's consultations" value={data.todaysConsultations} />
        <StatCard label="Pending patients" value={data.queue.length} />
        <StatCard label="High priority" value={data.highPriority.length} tone={data.highPriority.length > 0 ? 'alert' : 'default'} />
        <StatCard label="Pending referrals" value={data.pendingReferrals.length} />
        <StatCard label="Upcoming follow-ups" value={data.upcomingFollowUps.length} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Patient queue" action={<span className="text-xs text-slate-500">Highest priority first, then longest waiting</span>}>
            {data.queue.length === 0 ? (
              <EmptyState title="No patients waiting" />
            ) : (
              <div className="space-y-2">
                {data.queue.map((c) => (
                  <ConsultationCard key={c._id} consultation={c} to={`/doctor/consultations/${c._id}`} />
                ))}
              </div>
            )}
          </Card>

          <Card title="Pending referrals" action={<Link to="/doctor/referrals" className="text-sm text-brand-700 hover:underline">View all</Link>}>
            {data.pendingReferrals.length === 0 ? (
              <p className="text-sm text-slate-500">No pending referrals.</p>
            ) : (
              <div className="space-y-2">
                {data.pendingReferrals.map((r) => (
                  <ReferralCard key={r._id} referral={r} role="DOCTOR" onChanged={reload} />
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card title="Upcoming follow-ups">
          {data.upcomingFollowUps.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming follow-ups.</p>
          ) : (
            <div className="space-y-2">
              {data.upcomingFollowUps.map((f) => (
                <FollowUpCard key={f._id} followUp={f} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
