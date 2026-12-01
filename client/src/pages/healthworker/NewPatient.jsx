import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import useFetch from '../../hooks/useFetch';
import PatientForm from '../../components/PatientForm';
import { Card, ErrorBox, Loading, PageHeader } from '../../components/ui';
import { getErrorMessage } from '../../utils/format';

// One page for two routes: /patients/new (register) and /patients/:id/edit (edit).
export default function NewPatient() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const existing = useFetch(() => (id ? patientService.get(id) : Promise.resolve(null)), [id]);

  const save = async (payload) => {
    setSaving(true);
    setError('');
    try {
      const result = id ? await patientService.update(id, payload) : await patientService.create(payload);
      navigate(`/healthworker/patients/${result.patient._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  if (existing.loading) return <Loading />;

  return (
    <>
      <PageHeader title={id ? 'Edit patient' : 'Register patient'} />
      <ErrorBox message={existing.error} onRetry={existing.reload} />
      <Card>
        <div className="mb-4">
          <ErrorBox message={error} />
        </div>
        <PatientForm patient={existing.data?.patient} onSubmit={save} loading={saving} submitLabel={id ? 'Save changes' : 'Register patient'} />
      </Card>
    </>
  );
}
