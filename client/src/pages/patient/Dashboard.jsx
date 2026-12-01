import { Link } from 'react-router-dom';
import dashboardService from '../../services/dashboardService';
import notificationService from '../../services/notificationService';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import AppointmentCard from '../../components/AppointmentCard';
import { Button, Card, EmptyState, ErrorBox, Loading, PageHeader, StatCard } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => dashboardService.patient(), []);

  const markAllRead = async () => {
    await notificationService.markAllRead();
    reload();
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const notifications = data.notifications || [];
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="A summary of your care" />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Upcoming appointments" value={data.upcomingAppointments.length} />
        <StatCard label="Active referrals" value={data.activeReferrals.length} />
        <StatCard label="Pending follow-ups" value={data.pendingFollowUps.length} />
        <StatCard label="Unread notifications" value={unread} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Upcoming appointments" action={<Link to="/patient/appointments" className="text-sm text-brand-700 hover:underline">View all</Link>}>
          {data.upcomingAppointments.length === 0 ? (
            <EmptyState title="No upcoming appointments" action={<Link to="/patient/appointments"><Button variant="secondary">Book one</Button></Link>} />
          ) : (
            <div className="space-y-2">
              {data.upcomingAppointments.slice(0, 3).map((a) => (
                <AppointmentCard key={a._id} appointment={a} role="PATIENT" onChanged={reload} />
              ))}
            </div>
          )}
        </Card>

        <Card
          title="Notifications"
          action={unread > 0 && <Button size="sm" variant="ghost" onClick={markAllRead}>Mark all read</Button>}
        >
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500">No notifications.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <li key={n._id} className="py-2 text-sm">
                  <p className={n.isRead ? 'text-slate-700' : 'font-semibold text-slate-900'}>{n.title}</p>
                  <p className="text-slate-600">{n.message}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
