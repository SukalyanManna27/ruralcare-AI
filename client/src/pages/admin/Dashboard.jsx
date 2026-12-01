import dashboardService from '../../services/dashboardService';
import useFetch from '../../hooks/useFetch';
import { BarCard, LineCard, objectToChartData } from '../../components/charts';
import { ErrorBox, Loading, PageHeader, StatCard } from '../../components/ui';
import { REFERRAL_STATUSES } from '../../utils/constants';

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.admin(), []);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const t = data.totals;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="System-wide overview" />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total patients" value={t.patients} />
        <StatCard label="Total consultations" value={t.consultations} />
        <StatCard label="Today's consultations" value={t.todaysConsultations} />
        <StatCard label="Pending referrals" value={t.pendingReferrals} />
        <StatCard label="Completed referrals" value={t.completedReferrals} />
        <StatCard label="Pending follow-ups" value={t.pendingFollowUps} />
        <StatCard label="Completed follow-ups" value={t.completedFollowUps} />
        <StatCard label="Facilities" value={t.facilities} />
        <StatCard label="Doctors" value={t.doctors} />
        <StatCard label="Health workers" value={t.healthWorkers} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <LineCard title="Consultations, last 7 days" data={data.consultationsPerDay.map((d) => ({ name: d.date.slice(5), value: d.count }))} />
        <BarCard title="Referrals by status" data={objectToChartData(data.referralsByStatus, REFERRAL_STATUSES)} />
      </div>
    </>
  );
}
