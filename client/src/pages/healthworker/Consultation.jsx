import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import consultationService from '../../services/consultationService';
import patientService from '../../services/patientService';
import useFetch from '../../hooks/useFetch';
import SymptomForm from '../../components/SymptomForm';
import VitalsForm from '../../components/VitalsForm';
import VoiceEntry from '../../components/VoiceEntry';
import { Button, Card, ErrorBox, Loading, PageHeader } from '../../components/ui';
import { getErrorMessage, patientSummaryLine } from '../../utils/format';

// Health worker records symptoms + vitals.
//   /patients/:patientId/consultation/new  -> create
//   /consultations/:id                     -> edit (until the doctor has completed it)
export default function Consultation() {
  const { patientId, id } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const loaded = useFetch(async () => {
    if (id) {
      const { consultation } = await consultationService.get(id);
      return { consultation, patient: consultation.patient };
    }
    const { patient } = await patientService.get(patientId);
    return { consultation: null, patient };
  }, [id, patientId]);

  const form = useForm({ defaultValues: { symptoms: [], symptomNotes: '', duration: '', vitals: {} } });
  const { handleSubmit, reset, setValue, getValues, formState } = form;

  // When editing, fill the form once the saved consultation arrives.
  useEffect(() => {
    const saved = loaded.data?.consultation;
    if (saved) {
      reset({ symptoms: saved.symptoms || [], symptomNotes: saved.symptomNotes || '', duration: saved.duration || '', vitals: saved.vitals || {} });
    }
  }, [loaded.data, reset]);

  // Voice/text helper result, already confirmed by the health worker, is merged into the form.
  const applyExtracted = ({ symptoms, duration, notes }) => {
    const current = getValues('symptoms') || [];
    const merged = [...current];
    symptoms.forEach((symptom) => {
      if (!merged.some((item) => item.toLowerCase() === symptom.toLowerCase())) merged.push(symptom);
    });
    setValue('symptoms', merged, { shouldDirty: true, shouldValidate: true });
    if (duration && !getValues('duration')) setValue('duration', duration, { shouldDirty: true });
    if (notes) setValue('symptomNotes', [getValues('symptomNotes'), notes].filter(Boolean).join(' '), { shouldDirty: true });
  };

  const submit = async (values) => {
    setError('');
    const payload = { symptoms: values.symptoms, symptomNotes: values.symptomNotes, duration: values.duration, vitals: values.vitals };
    try {
      const result = id
        ? await consultationService.update(id, payload)
        : await consultationService.create({ ...payload, patientId });
      navigate(`/healthworker/consultations/${result.consultation._id}/assessment`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loaded.loading) return <Loading />;
  if (loaded.error) return <ErrorBox message={loaded.error} onRetry={loaded.reload} />;

  const { patient, consultation } = loaded.data;
  const locked = consultation?.status === 'COMPLETED';

  return (
    <>
      <PageHeader
        title={id ? 'Edit consultation' : 'New consultation'}
        subtitle={`${patient.name} · ${patientSummaryLine(patient)}`}
      />
      {locked && <ErrorBox message="This consultation is completed and can no longer be edited." />}
      {id && consultation?.aiAssessment && !locked && (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Saving changes clears the earlier AI assessment. You can run it again afterwards.
        </p>
      )}

      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <Card title="Quick entry">
          <VoiceEntry onApply={applyExtracted} />
        </Card>
        <Card title="Symptoms">
          <SymptomForm form={form} />
        </Card>
        <Card title="Vitals">
          <VitalsForm form={form} />
        </Card>
        <ErrorBox message={error} />
        {Object.keys(formState.errors).length > 0 && <ErrorBox message="Please fix the highlighted fields." />}
        <Button type="submit" loading={formState.isSubmitting} disabled={locked}>
          {id ? 'Save and continue' : 'Save and continue to assessment'}
        </Button>
      </form>
    </>
  );
}
