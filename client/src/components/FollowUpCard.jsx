import { useState } from 'react';
import followUpService from '../services/followUpService';
import { formatDate, getErrorMessage } from '../utils/format';
import { Badge, Button, ErrorBox } from './ui';

// displayStatus is calculated by the server (PENDING becomes OVERDUE once the date has passed).
export default function FollowUpCard({ followUp, canAct = false, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const change = async (status) => {
    setBusy(true);
    setError('');
    try {
      await followUpService.update(followUp._id, { status });
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {followUp.patient?.name && <p className="text-sm font-semibold">{followUp.patient.name}</p>}
          <p className="text-sm text-slate-800">{followUp.reason}</p>
          <p className="text-xs text-slate-500">
            Due {formatDate(followUp.dueDate)}
            {followUp.assignedHealthWorker?.name ? ` · ${followUp.assignedHealthWorker.name}` : ''}
          </p>
        </div>
        <Badge value={followUp.displayStatus || followUp.status} />
      </div>
      {followUp.instructions && <p className="mt-2 text-sm text-slate-600">{followUp.instructions}</p>}

      {canAct && followUp.status === 'PENDING' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" loading={busy} onClick={() => change('COMPLETED')}>Mark done</Button>
          <Button size="sm" variant="secondary" loading={busy} onClick={() => change('MISSED')}>Mark missed</Button>
        </div>
      )}
      <div className="mt-2">
        <ErrorBox message={error} />
      </div>
    </div>
  );
}
