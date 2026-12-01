import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import appointmentService from '../services/appointmentService';
import facilityService from '../services/facilityService';
import patientService from '../services/patientService';
import userService from '../services/userService';
import useDebounce from '../hooks/useDebounce';
import useFetch from '../hooks/useFetch';
import { getErrorMessage, todayInputValue } from '../utils/format';
import { Button, ErrorBox, Field, Loading, inputClass } from './ui';

// Pick a doctor -> pick a date -> pick one of the free slots the SERVER calculated -> book.
// The app never invents availability. Slots come from the doctor's saved weekly hours.
//   patientId: who the appointment is for (patients booking for themselves omit it)
//   referral:  when given, the doctor list is limited to the receiving facility and the booking
//              is linked to the referral.
export default function BookAppointment({ patientId, referral, onBooked }) {
  const { user } = useAuth();
  const isPatient = user.role === 'PATIENT';

  const [chosenPatient, setChosenPatient] = useState(patientId || '');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(todayInputValue());
  const [slots, setSlots] = useState([]);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const doctors = useFetch(async () => {
    if (referral) {
      const { doctors: list } = await facilityService.get(referral.receivingFacility._id || referral.receivingFacility);
      return list;
    }
    return (await userService.staff({ role: 'DOCTOR' })).users;
  }, [referral?._id]);

  useEffect(() => {
    if (!doctorId || !date) return setSlots([]);
    let cancelled = false;
    setLoadingSlots(true);
    setTime('');
    appointmentService
      .slots(doctorId, date)
      .then((data) => !cancelled && setSlots(data.slots))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoadingSlots(false));
    return () => {
      cancelled = true;
    };
  }, [doctorId, date]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await appointmentService.create({
        ...(isPatient ? {} : { patientId: chosenPatient }),
        doctorId,
        date,
        time,
        type: referral ? 'REFERRAL' : 'CONSULTATION',
        ...(referral ? { referralId: referral._id } : {}),
        ...(reason ? { reason } : {}),
      });
      onBooked?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {!isPatient && !patientId && <PatientPicker value={chosenPatient} onChange={setChosenPatient} />}

      <Field label="Doctor">
        {doctors.loading ? (
          <Loading text="Loading doctors…" />
        ) : (
          <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} className={inputClass} required>
            <option value="">Select a doctor</option>
            {(doctors.data || []).map((doctor) => (
              <option key={doctor._id} value={doctor._id}>
                Dr {doctor.name}
                {doctor.specialization ? ` (${doctor.specialization})` : ''}
                {doctor.facility?.name ? ` · ${doctor.facility.name}` : ''}
              </option>
            ))}
          </select>
        )}
      </Field>

      <Field label="Date">
        <input type="date" min={todayInputValue()} value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} required />
      </Field>

      <fieldset>
        <legend className="mb-1 text-sm font-medium text-slate-700">Available times</legend>
        {loadingSlots && <Loading text="Checking availability…" />}
        {!loadingSlots && doctorId && slots.length === 0 && <p className="text-sm text-slate-500">No free slots on this date. Try another day.</p>}
        {!doctorId && <p className="text-sm text-slate-500">Choose a doctor to see free times.</p>}
        <div className="flex flex-wrap gap-2">
          {slots.map((slot) => (
            <button
              key={slot}
              type="button"
              aria-pressed={time === slot}
              onClick={() => setTime(slot)}
              className={`min-h-10 rounded-md border px-3 text-sm ${
                time === slot ? 'border-brand-700 bg-brand-50 font-medium text-brand-700' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </fieldset>

      {!referral && (
        <Field label="Reason (optional)">
          <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} className={inputClass} />
        </Field>
      )}

      <ErrorBox message={error} />
      <Button type="submit" loading={saving} disabled={!time || (!isPatient && !chosenPatient)}>
        Book appointment
      </Button>
    </form>
  );
}

// Health workers booking without a fixed patient search for one here.
function PatientPicker({ value, onChange }) {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query);
  const results = useFetch(() => (debounced.length >= 2 ? patientService.search(debounced) : Promise.resolve({ patients: [] })), [debounced]);

  return (
    <div className="space-y-2">
      <Field label="Patient" hint="Search by name, phone or patient code">
        <input value={query} onChange={(event) => setQuery(event.target.value)} className={inputClass} placeholder="Start typing…" />
      </Field>
      {(results.data?.patients || []).length > 0 && (
        <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} size={Math.min(results.data.patients.length + 1, 5)} aria-label="Matching patients">
          {results.data.patients.map((patient) => (
            <option key={patient._id} value={patient._id}>
              {patient.name} · {patient.patientCode}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
