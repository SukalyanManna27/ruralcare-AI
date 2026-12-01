import { useState } from 'react';
import referralService from '../services/referralService';
import { formatDate, getErrorMessage } from '../utils/format';
import BookAppointment from './BookAppointment';
import { Badge, Button, ErrorBox, Modal } from './ui';

// One referral with the buttons for its next allowed step.
// The server decides who may do what; the buttons here only follow the normal order:
// CREATED -> ACCEPTED -> SCHEDULED -> COMPLETED (or CANCELLED at any point before completion).
export default function ReferralCard({ referral, role, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const isStaff = role !== 'PATIENT';

  const changeStatus = async (status) => {
    setBusy(true);
    setError('');
    try {
      await referralService.updateStatus(referral._id, status);
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const { status } = referral;
  const open = status !== 'COMPLETED' && status !== 'CANCELLED';

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {isStaff && referral.patient && <p className="text-sm font-semibold">{referral.patient.name}</p>}
          <p className="text-sm text-slate-800">
            {referral.referringFacility?.name} → <span className="font-medium">{referral.receivingFacility?.name}</span>
          </p>
          <p className="text-xs text-slate-500">
            {referral.department} · {formatDate(referral.createdAt)}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge value={status} />
          <Badge value={referral.priority} />
        </div>
      </div>

      <p className="mt-2 text-sm text-slate-700">{referral.reason}</p>
      {referral.appointment && (
        <p className="mt-1 text-xs text-slate-500">
          Appointment: {formatDate(referral.appointment.date)} at {referral.appointment.time}
        </p>
      )}

      {isStaff && open && (
        <div className="mt-3 flex flex-wrap gap-2">
          {status === 'CREATED' && <Button size="sm" loading={busy} onClick={() => changeStatus('ACCEPTED')}>Accept</Button>}
          {status === 'ACCEPTED' && <Button size="sm" onClick={() => setScheduling(true)}>Schedule appointment</Button>}
          {status === 'SCHEDULED' && <Button size="sm" loading={busy} onClick={() => changeStatus('COMPLETED')}>Mark completed</Button>}
          <Button size="sm" variant="secondary" loading={busy} onClick={() => changeStatus('CANCELLED')}>
            Cancel referral
          </Button>
        </div>
      )}
      <div className="mt-2">
        <ErrorBox message={error} />
      </div>

      {scheduling && (
        <Modal title="Schedule referral appointment" onClose={() => setScheduling(false)}>
          <BookAppointment
            referral={referral}
            patientId={referral.patient?._id}
            onBooked={() => {
              setScheduling(false);
              onChanged?.();
            }}
          />
        </Modal>
      )}
    </div>
  );
}
