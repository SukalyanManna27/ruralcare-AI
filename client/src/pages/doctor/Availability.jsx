import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/userService';
import { Button, Card, ErrorBox, PageHeader, inputClass } from '../../components/ui';
import { DAY_NAMES } from '../../utils/constants';
import { getErrorMessage } from '../../utils/format';

// The doctor's weekly hours. Bookable slots are calculated from these on the server.
export default function Availability() {
  const { user, refreshUser } = useAuth();

  // One row per weekday. (The server supports several windows per day; this screen edits one.)
  const [rows, setRows] = useState(() =>
    DAY_NAMES.map((_, day) => {
      const saved = (user.availability || []).find((window) => window.dayOfWeek === day);
      return { dayOfWeek: day, enabled: Boolean(saved), startTime: saved?.startTime || '09:00', endTime: saved?.endTime || '13:00', slotMinutes: saved?.slotMinutes || 20 };
    })
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const change = (day, field, value) => setRows((previous) => previous.map((row) => (row.dayOfWeek === day ? { ...row, [field]: value } : row)));

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const availability = rows
        .filter((row) => row.enabled)
        .map(({ dayOfWeek, startTime, endTime, slotMinutes }) => ({ dayOfWeek, startTime, endTime, slotMinutes: Number(slotMinutes) }));
      await userService.updateAvailability(user._id, availability);
      await refreshUser();
      setMessage('Availability saved.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="My availability" subtitle="Patients and health workers can only book inside these hours" />
      <Card>
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.dayOfWeek} className="grid grid-cols-[7rem_1fr] items-center gap-3 sm:grid-cols-[8rem_auto_auto_auto]">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" className="h-4 w-4" checked={row.enabled} onChange={(e) => change(row.dayOfWeek, 'enabled', e.target.checked)} />
                {DAY_NAMES[row.dayOfWeek].slice(0, 3)}
              </label>
              <div className="flex items-center gap-2">
                <input type="time" disabled={!row.enabled} value={row.startTime} onChange={(e) => change(row.dayOfWeek, 'startTime', e.target.value)} className={`${inputClass} w-32`} aria-label={`${DAY_NAMES[row.dayOfWeek]} start`} />
                <span className="text-slate-400">to</span>
                <input type="time" disabled={!row.enabled} value={row.endTime} onChange={(e) => change(row.dayOfWeek, 'endTime', e.target.value)} className={`${inputClass} w-32`} aria-label={`${DAY_NAMES[row.dayOfWeek]} end`} />
              </div>
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                <select disabled={!row.enabled} value={row.slotMinutes} onChange={(e) => change(row.dayOfWeek, 'slotMinutes', e.target.value)} className={`${inputClass} w-28`} aria-label="Minutes per appointment">
                  {[10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-3">
          <ErrorBox message={error} />
          {message && <p className="text-sm text-green-700">{message}</p>}
          <Button onClick={save} loading={saving}>Save availability</Button>
        </div>
      </Card>
    </>
  );
}
