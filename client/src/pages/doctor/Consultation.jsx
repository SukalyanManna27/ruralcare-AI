import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useParams } from 'react-router-dom';
import consultationService from '../../services/consultationService';
import followUpService from '../../services/followUpService';
import patientService from '../../services/patientService';
import referralService from '../../services/referralService';
import useFetch from '../../hooks/useFetch';
import AIResultCard from '../../components/AIResultCard';
import AISummaryPanel from '../../components/AISummaryPanel';
import FollowUpFields from '../../components/FollowUpFields';
import PatientRecord from '../../components/PatientRecord';
import ReferralFields from '../../components/ReferralFields';
import { Badge, Button, Card, ErrorBox, Field, InfoItem, Loading, PageHeader, inputClass } from '../../components/ui';
import { formatDateTime, getErrorMessage, patientSummaryLine } from '../../utils/format';

// The doctor's working screen, following the order in the spec:
// current visit -> AI summary beside the original record -> decision -> (referral) -> (follow-up)
export default function DoctorConsultation() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(async () => {
    const { consultation } = await consultationService.get(id);
    const record = await patientService.get(consultation.patient._id);
    return { consultation, record };
  }, [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { consultation, record } = data;
  const { patient, vitals = {} } = consultation;
  const vitalsText = [
    vitals.temperature != null && `Temperature ${vitals.temperature}°F`,
    vitals.systolic != null && `BP ${vitals.systolic}/${vitals.diastolic}`,
    vitals.heartRate != null && `Heart rate ${vitals.heartRate}`,
    vitals.spo2 != null && `SpO2 ${vitals.spo2}%`,
    vitals.respiratoryRate != null && `Resp. rate ${vitals.respiratoryRate}`,
    vitals.weight != null && `${vitals.weight} kg`,
  ].filter(Boolean).join(' · ');

  return (
    <>
      <PageHeader
        title={patient.name}
        subtitle={`${patientSummaryLine(patient)} · ${patient.patientCode}`}
        actions={<><Badge value={consultation.queuePriority} label={`Queue: ${consultation.queuePriority}`} /><Badge value={consultation.status} /></>}
      />

      <div className="space-y-4">
        <Card title="Current visit">
          <dl className="grid gap-4 sm:grid-cols-2">
            <InfoItem label="Symptoms">{consultation.symptoms?.join(', ')}</InfoItem>
            <InfoItem label="Duration">{consultation.duration}</InfoItem>
            <InfoItem label="Other details">{consultation.symptomNotes}</InfoItem>
            <InfoItem label="Vitals">{vitalsText}</InfoItem>
            <InfoItem label="Recorded by">{consultation.healthWorker?.name}</InfoItem>
            <InfoItem label="Visit date">{formatDateTime(consultation.createdAt)}</InfoItem>
          </dl>
        </Card>

        {consultation.aiAssessment && <AIResultCard assessment={consultation.aiAssessment} />}

        {/* AI summary on the left, the ORIGINAL record on the right, so the doctor can verify. */}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <AISummaryPanel consultationId={id} summary={consultation.aiSummary} onGenerated={reload} />
          <div>
            <h2 className="mb-2 text-sm font-semibold text-slate-900">Original patient record</h2>
            <PatientRecord data={record} sections={['info', 'allergies', 'history', 'consultations']} consultationBase="/doctor/consultations" />
          </div>
        </div>

        {consultation.status === 'COMPLETED' ? (
          <Card title="Doctor's decision">
            <dl className="grid gap-4 sm:grid-cols-2">
              <InfoItem label="Decision"><Badge value={consultation.doctorDecision?.decision} /></InfoItem>
              <InfoItem label="Decided">{formatDateTime(consultation.doctorDecision?.decidedAt)}</InfoItem>
              <InfoItem label="Clinical notes">{consultation.clinicalNotes}</InfoItem>
              <InfoItem label="Decision notes">{consultation.doctorDecision?.notes}</InfoItem>
            </dl>
          </Card>
        ) : (
          <DecisionForm consultation={consultation} onSaved={reload} />
        )}
      </div>
    </>
  );
}

function DecisionForm({ consultation, onSaved }) {
  const form = useForm({ defaultValues: { decision: 'LOCAL_TREATMENT', referral: { priority: 'NORMAL' }, addFollowUp: false } });
  const { register, handleSubmit, watch, formState } = form;
  const [error, setError] = useState('');
  // Remember what was already created, so pressing "Save" again after a failure never duplicates it.
  const created = useRef({ referral: false, followUp: false });

  const decision = watch('decision');
  const addFollowUp = watch('addFollowUp');
  const patientId = consultation.patient._id;
  const consultationId = consultation._id;

  const submit = async (values) => {
    setError('');
    try {
      if (values.decision === 'REFERRED' && !created.current.referral) {
        await referralService.create({ ...values.referral, patientId, consultationId });
        created.current.referral = true;
      }
      if (values.addFollowUp && !created.current.followUp) {
        await followUpService.create({ ...values.followUp, patientId, consultationId });
        created.current.followUp = true;
      }
      await consultationService.recordDecision(consultationId, {
        clinicalNotes: values.clinicalNotes,
        decision: values.decision,
        decisionNotes: values.decisionNotes,
      });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Card title="Consultation and decision">
        <div className="space-y-4">
          <Field label="Clinical notes" error={formState.errors.clinicalNotes?.message}>
            <textarea rows={4} className={inputClass} {...register('clinicalNotes', { required: 'Write your clinical notes' })} />
          </Field>

          <fieldset>
            <legend className="mb-1 text-sm font-medium text-slate-700">Your decision</legend>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="radio" value="LOCAL_TREATMENT" {...register('decision')} /> Treat at this facility</label>
              <label className="flex items-center gap-2"><input type="radio" value="REFERRED" {...register('decision')} /> Refer to another facility</label>
            </div>
          </fieldset>

          <Field label="Decision notes (optional)">
            <input className={inputClass} {...register('decisionNotes')} />
          </Field>
        </div>
      </Card>

      {decision === 'REFERRED' && (
        <Card title="Referral">
          <ReferralFields form={form} prefix="referral" excludeFacilityId={consultation.facility?._id || consultation.facility} />
        </Card>
      )}

      <Card title="Follow-up">
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" {...register('addFollowUp')} /> Schedule a follow-up
        </label>
        {addFollowUp && <FollowUpFields form={form} prefix="followUp" />}
      </Card>

      <ErrorBox message={error} />
      <Button type="submit" loading={formState.isSubmitting}>Complete consultation</Button>
    </form>
  );
}
