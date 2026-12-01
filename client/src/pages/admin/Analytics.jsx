import dashboardService from '../../services/dashboardService';
import useFetch from '../../hooks/useFetch';
import { BarCard, objectToChartData } from '../../components/charts';
import { Badge, Card, ErrorBox, Loading, PageHeader } from '../../components/ui';
import { APPOINTMENT_STATUSES, FACILITY_TYPE_LABELS, REFERRAL_STATUSES } from '../../utils/constants';
import { formatDateTime, humanize } from '../../utils/format';

export default function Analytics() {
  const stats = useFetch(() => dashboardService.admin(), []);
  const audit = useFetch(() => dashboardService.auditLogs(), []);

  if (stats.loading) return <Loading />;
  if (stats.error) return <ErrorBox message={stats.error} onRetry={stats.reload} />;
  const d = stats.data;

  return (
    <>
      <PageHeader title="Analytics" />
      <div className="grid gap-4 lg:grid-cols-3">
        <BarCard title="Referrals" data={objectToChartData(d.referralsByStatus, REFERRAL_STATUSES)} />
        <BarCard title="Appointments" data={objectToChartData(d.appointmentsByStatus, APPOINTMENT_STATUSES)} />
        <BarCard title="Follow-ups" data={objectToChartData(d.followUpsByStatus, ['PENDING', 'COMPLETED', 'MISSED'])} />
      </div>

      <Card title="Facilities" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Facility</th><th className="py-2 pr-3">Type</th><th className="py-2 pr-3">Doctors</th>
                <th className="py-2 pr-3">Health workers</th><th className="py-2 pr-3">Consultations</th><th className="py-2 pr-3">Referrals sent</th><th className="py-2">Referrals received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {d.facilityStats.map((f) => (
                <tr key={f._id}>
                  <td className="py-2 pr-3 font-medium">{f.name}</td>
                  <td className="py-2 pr-3">{FACILITY_TYPE_LABELS[f.type]}</td>
                  <td className="py-2 pr-3">{f.doctors}</td>
                  <td className="py-2 pr-3">{f.healthWorkers}</td>
                  <td className="py-2 pr-3">{f.consultations}</td>
                  <td className="py-2 pr-3">{f.referralsSent}</td>
                  <td className="py-2">{f.referralsReceived}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Recent activity (audit log)" className="mt-4">
        {audit.loading && <Loading />}
        <ErrorBox message={audit.error} onRetry={audit.reload} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr><th className="py-2 pr-3">When</th><th className="py-2 pr-3">Who</th><th className="py-2 pr-3">Action</th><th className="py-2">Record</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(audit.data?.logs || []).map((log) => (
                <tr key={log._id}>
                  <td className="whitespace-nowrap py-2 pr-3 text-slate-500">{formatDateTime(log.createdAt)}</td>
                  <td className="py-2 pr-3">{log.user?.name || 'Unknown'} {log.role && <Badge value="" label={humanize(log.role)} />}</td>
                  <td className="py-2 pr-3">{humanize(log.action)}</td>
                  <td className="py-2 text-slate-500">{log.entityType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
