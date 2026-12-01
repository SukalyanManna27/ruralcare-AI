import { useState } from 'react';
import appointmentService from '../services/appointmentService';
import { formatDate, getErrorMessage, humanize } from '../utils/format';
import { Badge, Button, ErrorBox } from './ui';

export default function AppointmentCard({ appointment, role, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const change = async (status) => {
    setBusy(true);
    setError('');
    try {
      await appointmentService.updateStatus(appointment._id, status);
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const booked = appointment.status === 'BOOKED';
  const isPatient = role === 'PATIENT';

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">
            {formatDate(appointment.date)} · {appointment.time}
          </p>
          {!isPatient && appointment.patient && <p className="text-sm text-slate-800">{appointment.patient.name}</p>}
          <p className="text-xs text-slate-500">
            {appointment.doctor?.name ? `Dr ${appointment.doctor.name}` : ''}
            {appointment.facility?.name ? ` · ${appointment.facility.name}` : ''}
          </p>
          <p className="text-xs text-slate-500">{humanize(appointment.type)}</p>
        </div>
        <Badge value={appointment.status} />
      </div>

      {booked && (
        <div className="mt-3 flex flex-wrap gap-2">
          {!isPatient && (
            <>
              <Button size="sm" loading={busy} onClick={() => change('COMPLETED')}>Mark attended</Button>
              <Button size="sm" variant="secondary" loading={busy} onClick={() => change('MISSED')}>Mark missed</Button>
            </>
          )}
          <Button size="sm" variant="secondary" loading={busy} onClick={() => change('CANCELLED')}>Cancel</Button>
        </div>
      )}
      <div className="mt-2">
        <ErrorBox message={error} />
      </div>
    </div>
  );
}
