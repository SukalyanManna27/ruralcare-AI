import { useParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import useFetch from '../../hooks/useFetch';
import PatientRecord from '../../components/PatientRecord';
import { ErrorBox, Loading, PageHeader } from '../../components/ui';
import { patientSummaryLine } from '../../utils/format';

export default function DoctorPatientDetails() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => patientService.get(id), [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader title={data.patient.name} subtitle={`${patientSummaryLine(data.patient)} · ${data.patient.patientCode}`} />
      <PatientRecord data={data} canAddRecord onChanged={reload} consultationBase="/doctor/consultations" showAI />
    </>
  );
}
