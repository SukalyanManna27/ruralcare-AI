import { useState } from 'react';
import { Link } from 'react-router-dom';
import dashboardService from '../../services/dashboardService';
import useFetch from '../../hooks/useFetch';
import ConsultationCard from '../../components/ConsultationCard';
import FollowUpCard from '../../components/FollowUpCard';
import { Button, Card, EmptyState, ErrorBox, Loading, PageHeader, StatCard, Tabs } from '../../components/ui';

export default function HealthWorkerDashboard() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.healthWorker(), []);
  const [bucket, setBucket] = useState('today');

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const tabs = [
    { value: 'today', label: "Today's", count: data.counts.today },
    { value: 'overdue', label: 'Overdue', count: data.counts.overdue },
    { value: 'upcoming', label: 'Upcoming', count: data.counts.upcoming },
    { value: 'completed', label: 'Completed', count: data.counts.completed },
  ];
  const list = data.followUps[bucket] || [];

  return (
    <>
      <PageHeader
        title="Dashboard"
        actions={
          <>
            <Link to="/healthworker/patients"><Button>Find patient</Button></Link>
            <Link to="/healthworker/patients/new"><Button variant="secondary">Register patient</Button></Link>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Follow-ups today" value={data.counts.today} />
        <StatCard label="Overdue" value={data.counts.overdue} tone={data.counts.overdue > 0 ? 'alert' : 'default'} />
        <StatCard label="Upcoming" value={data.counts.upcoming} />
        <StatCard label="Completed" value={data.counts.completed} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Follow-ups">
            <Tabs tabs={tabs} value={bucket} onChange={setBucket} />
            {list.length === 0 ? (
              <EmptyState title="Nothing here" />
            ) : (
              <div className="space-y-2">
                {list.map((f) => <FollowUpCard key={f._id} followUp={f} canAct onChanged={reload} />)}
              </div>
            )}
          </Card>
        </div>

        <Card title="Unfinished consultations">
          {data.drafts.length === 0 ? (
            <p className="text-sm text-slate-500">No consultations waiting to be sent to a doctor.</p>
          ) : (
            <div className="space-y-2">
              {data.drafts.map((c) => (
                <ConsultationCard key={c._id} consultation={c} to={`/healthworker/consultations/${c._id}/assessment`} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
