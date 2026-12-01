import { useState } from 'react';
import appointmentService from '../../services/appointmentService';
import useFetch from '../../hooks/useFetch';
import AppointmentCard from '../../components/AppointmentCard';
import BookAppointment from '../../components/BookAppointment';
import { Button, EmptyState, ErrorBox, Loading, Modal, PageHeader, inputClass } from '../../components/ui';
import { APPOINTMENT_STATUSES } from '../../utils/constants';
import { humanize } from '../../utils/format';

// Patients and health workers can book. Doctors and health workers can mark attended / missed.
export default function AppointmentsPage({ role }) {
  const [status, setStatus] = useState('');
  const [booking, setBooking] = useState(false);
  const { data, loading, error, reload } = useFetch(() => appointmentService.list(status ? { status } : {}), [status]);
  const canBook = role === 'PATIENT' || role === 'HEALTH_WORKER';

  return (
    <>
      <PageHeader
        title="Appointments"
        actions={
          <>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={`${inputClass} w-40`} aria-label="Filter by status">
              <option value="">All statuses</option>
              {APPOINTMENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
            {canBook && <Button onClick={() => setBooking(true)}>Book appointment</Button>}
          </>
        }
      />
      <ErrorBox message={error} onRetry={reload} />
      {loading && <Loading />}
      {data && data.appointments.length === 0 && <EmptyState title="No appointments found" />}
      <div className="grid gap-3 lg:grid-cols-2">
        {data?.appointments.map((appointment) => (
          <AppointmentCard key={appointment._id} appointment={appointment} role={role} onChanged={reload} />
        ))}
      </div>

      {booking && (
        <Modal title="Book appointment" onClose={() => setBooking(false)}>
          <BookAppointment
            onBooked={() => {
              setBooking(false);
              reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}
