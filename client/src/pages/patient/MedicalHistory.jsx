import patientService from '../../services/patientService';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import PatientRecord from '../../components/PatientRecord';
import { ErrorBox, Loading, PageHeader } from '../../components/ui';

export default function MedicalHistory() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => patientService.get(user.patientProfile), [user.patientProfile]);

  return (
    <>
      <PageHeader title="Medical history" subtitle="Conditions, reports and past visits recorded by your care team" />
      <ErrorBox message={error} onRetry={reload} />
      {loading && <Loading />}
      {data && <PatientRecord data={data} sections={['history', 'consultations']} />}
    </>
  );
}
