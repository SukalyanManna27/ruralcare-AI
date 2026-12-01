import { useState } from 'react';
import { useForm } from 'react-hook-form';
import patientService from '../services/patientService';
import { formatDate, getErrorMessage, humanize, todayInputValue } from '../utils/format';
import ConsultationCard from './ConsultationCard';
import { Badge, Button, Card, ErrorBox, Field, InfoItem, inputClass } from './ui';

// The original patient record, shown as read-only sections. Used on the health worker and doctor
// patient pages, next to the AI summary, and on the patient's own pages.
//   data:             response of GET /patients/:id
//   consultationBase: URL prefix for consultation links (omit for no links)
//   canAddRecord:     show the "add condition / report" form (staff only)
export default function PatientRecord({ data, consultationBase, canAddRecord = false, onChanged, showAI = false, sections }) {
  // `sections` (optional) limits what is shown: info, allergies, history, consultations, referrals, followups
  const show = (key) => !sections || sections.includes(key);
  const { patient, medicalRecords = [], consultations = [], referrals = [], followUps = [] } = data;
  const conditions = medicalRecords.filter((record) => record.type === 'CONDITION');
  const reports = medicalRecords.filter((record) => record.type === 'REPORT');
  const place = [patient.address?.village, patient.address?.district, patient.address?.state].filter(Boolean).join(', ');

  return (
    <div className="space-y-4">
      {show('info') && (
        <Card title="Patient information">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <InfoItem label="Name">{patient.name}</InfoItem>
            <InfoItem label="Age / gender">{`${patient.age ?? '-'} yrs · ${humanize(patient.gender)}`}</InfoItem>
            <InfoItem label="Patient code">{patient.patientCode}</InfoItem>
            <InfoItem label="Phone">{patient.phone}</InfoItem>
            <InfoItem label="Address">{place}</InfoItem>
            <InfoItem label="Blood group">{patient.bloodGroup}</InfoItem>
            <InfoItem label="Emergency contact">
              {[patient.emergencyContact?.name, patient.emergencyContact?.relation && `(${patient.emergencyContact.relation})`, patient.emergencyContact?.phone]
                .filter(Boolean)
                .join(' ')}
            </InfoItem>
          </dl>
        </Card>
      )}

      {show('allergies') && (
        <Card title="Allergies and current medications">
          <dl className="grid gap-4 sm:grid-cols-2">
            <InfoItem label="Allergies">{patient.allergies?.length ? patient.allergies.join(', ') : 'None recorded'}</InfoItem>
            <InfoItem label="Current medications">{patient.currentMedications?.length ? patient.currentMedications.join(', ') : 'None recorded'}</InfoItem>
          </dl>
        </Card>
      )}

      {show('history') && (
        <Card title="Medical history">
          {conditions.length === 0 && <p className="text-sm text-slate-500">No conditions recorded.</p>}
          <ul className="divide-y divide-slate-100">
            {conditions.map((record) => (
              <li key={record._id} className="py-2 text-sm">
                <p className="font-medium text-slate-900">{record.title}</p>
                {record.description && <p className="text-slate-600">{record.description}</p>}
                <p className="text-xs text-slate-400">{formatDate(record.recordedDate || record.createdAt)}</p>
              </li>
            ))}
          </ul>
          {reports.length > 0 && (
            <>
              <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Reports</h3>
              <ul className="divide-y divide-slate-100">
                {reports.map((record) => (
                  <li key={record._id} className="py-2 text-sm">
                    <p className="font-medium text-slate-900">{record.title}</p>
                    {record.description && <p className="text-slate-600">{record.description}</p>}
                    <p className="text-xs text-slate-400">{formatDate(record.recordedDate || record.createdAt)}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
          {canAddRecord && <AddRecordForm patientId={patient._id} onAdded={onChanged} />}
        </Card>
      )}

      {show('consultations') && (
        <Card title="Consultations">
          {consultations.length === 0 ? (
            <p className="text-sm text-slate-500">No previous consultations.</p>
          ) : (
            <div className="space-y-2">
              {consultations.map((consultation) => (
                <div key={consultation._id}>
                  <ConsultationCard consultation={consultation} showPatient={false} to={consultationBase ? `${consultationBase}/${consultation._id}` : undefined} />
                  {consultation.vitals && <VitalsLine vitals={consultation.vitals} />}
                  {showAI && consultation.aiAssessment && (
                    <p className="mt-1 px-1 text-xs text-slate-500">AI suggested priority: {consultation.aiAssessment.priority}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {show('referrals') && (
        <Card title="Referrals">
          {referrals.length === 0 ? (
            <p className="text-sm text-slate-500">No referrals.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {referrals.map((referral) => (
                <li key={referral._id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    {referral.receivingFacility?.name} · {referral.department}
                  </span>
                  <Badge value={referral.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {show('followups') && (
        <Card title="Follow-ups">
          {followUps.length === 0 ? (
            <p className="text-sm text-slate-500">No follow-ups.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {followUps.map((followUp) => (
                <li key={followUp._id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    {followUp.reason} · due {formatDate(followUp.dueDate)}
                  </span>
                  <Badge value={followUp.displayStatus || followUp.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}

function VitalsLine({ vitals }) {
  const parts = [
    vitals.temperature != null && `Temp ${vitals.temperature}°F`,
    vitals.systolic != null && `BP ${vitals.systolic}/${vitals.diastolic}`,
    vitals.heartRate != null && `HR ${vitals.heartRate}`,
    vitals.spo2 != null && `SpO2 ${vitals.spo2}%`,
    vitals.respiratoryRate != null && `RR ${vitals.respiratoryRate}`,
    vitals.weight != null && `${vitals.weight} kg`,
  ].filter(Boolean);
  return parts.length ? <p className="mt-1 px-1 text-xs text-slate-500">{parts.join(' · ')}</p> : null;
}

// Adds a condition or report note to the patient's long-term history.
function AddRecordForm({ patientId, onAdded }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { type: 'CONDITION', recordedDate: todayInputValue() } });

  const submit = async (values) => {
    setError('');
    try {
      await patientService.addMedicalRecord(patientId, values);
      reset();
      setOpen(false);
      onAdded?.();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (!open) {
    return (
      <Button variant="secondary" size="sm" className="mt-4" onClick={() => setOpen(true)}>
        Add to history
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="mt-4 space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Type">
          <select className={inputClass} {...register('type')}>
            <option value="CONDITION">Condition</option>
            <option value="REPORT">Report</option>
          </select>
        </Field>
        <Field label="Title" error={errors.title?.message} className="sm:col-span-2">
          <input className={inputClass} {...register('title', { required: 'Title is required' })} />
        </Field>
      </div>
      <Field label="Details (optional)">
        <textarea rows={2} className={inputClass} {...register('description')} />
      </Field>
      <ErrorBox message={error} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={isSubmitting}>Save</Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
