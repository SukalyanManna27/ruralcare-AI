import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import useFetch from '../../hooks/useFetch';
import BookAppointment from '../../components/BookAppointment';
import PatientRecord from '../../components/PatientRecord';
import ReferralForm from '../../components/ReferralForm';
import { Button, ErrorBox, Loading, Modal, PageHeader } from '../../components/ui';
import { patientSummaryLine } from '../../utils/format';

export default function HealthWorkerPatientDetails() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => patientService.get(id), [id]);
  const [dialog, setDialog] = useState(null); // 'book' | 'refer' | null
  const close = () => setDialog(null);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { patient } = data;

  return (
    <>
      <PageHeader
        title={patient.name}
        subtitle={`${patientSummaryLine(patient)} · ${patient.patientCode}`}
        actions={
          <>
            <Link to={`/healthworker/patients/${id}/consultation/new`}>
              <Button>New consultation</Button>
            </Link>
            <Button variant="secondary" onClick={() => setDialog('book')}>Book appointment</Button>
            <Button variant="secondary" onClick={() => setDialog('refer')}>Refer patient</Button>
            <Link to={`/healthworker/patients/${id}/edit`}>
              <Button variant="secondary">Edit</Button>
            </Link>
          </>
        }
      />
      <PatientRecord data={data} canAddRecord onChanged={reload} consultationBase="/healthworker/consultations" />

      {dialog === 'book' && (
        <Modal title="Book appointment" onClose={close}>
          <BookAppointment patientId={id} onBooked={() => { close(); reload(); }} />
        </Modal>
      )}
      {dialog === 'refer' && (
        <Modal title="Refer patient" onClose={close}>
          <ReferralForm patientId={id} onCreated={() => { close(); reload(); }} />
        </Modal>
      )}
    </>
  );
}
