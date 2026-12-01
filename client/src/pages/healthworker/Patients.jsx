import { Link } from 'react-router-dom';
import PatientList from '../../components/PatientList';
import { Button, PageHeader } from '../../components/ui';

export default function Patients() {
  return (
    <>
      <PageHeader
        title="Patients"
        actions={
          <Link to="/healthworker/patients/new">
            <Button>Register patient</Button>
          </Link>
        }
      />
      <PatientList basePath="/healthworker/patients" emptyText="No patients found. Try another search or register a new patient." />
    </>
  );
}
