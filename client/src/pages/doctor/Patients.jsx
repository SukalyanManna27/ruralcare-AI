import PatientList from '../../components/PatientList';
import { PageHeader } from '../../components/ui';

export default function Patients() {
  return (
    <>
      <PageHeader title="My patients" subtitle="Patients who have been assigned to you" />
      <PatientList basePath="/doctor/patients" emptyText="No patients assigned to you yet." />
    </>
  );
}
