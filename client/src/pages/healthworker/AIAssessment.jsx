import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import aiService from '../../services/aiService';
import consultationService from '../../services/consultationService';
import userService from '../../services/userService';
import useFetch from '../../hooks/useFetch';
import AIResultCard from '../../components/AIResultCard';
import { Badge, Button, Card, ErrorBox, Field, InfoItem, Loading, PageHeader, inputClass } from '../../components/ui';
import { PRIORITIES } from '../../utils/constants';
import { getErrorMessage, humanize } from '../../utils/format';

// Step 2 for the health worker: optionally run the AI assessment, REVIEW it, then send the case
// to a doctor. The health worker (not the AI) chooses the queue priority.
export default function AIAssessment() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => consultationService.get(id), [id]);
  const doctors = useFetch(() => userService.staff({ role: 'DOCTOR' }), []);

  const [running, setRunning] = useState(false);
  const [aiError, setAiError] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [reviewed, setReviewed] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sent, setSent] = useState(false);

  const assessment = data?.consultation.aiAssessment;

  // Pre-select the AI's suggestion, but the health worker can change it.
  useEffect(() => {
    if (assessment?.priority) setPriority(assessment.priority);
  }, [assessment?.priority]);

  const runAssessment = async () => {
    setRunning(true);
    setAiError('');
    try {
      await aiService.assessment(id);
      setReviewed(false);
      await reload();
    } catch (err) {
      setAiError(getErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const send = async () => {
    setSending(true);
    setSendError('');
    try {
      await consultationService.sendToDoctor(id, { doctorId, queuePriority: priority });
      setSent(true);
      reload();
    } catch (err) {
      setSendError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { consultation } = data;
  const { patient, vitals = {} } = consultation;
  const alreadySent = consultation.status !== 'DRAFT';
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
        title="Assessment and hand-over"
        subtitle={patient?.name}
        actions={!alreadySent && <Link to={`/healthworker/consultations/${id}`}><Button variant="secondary">Edit symptoms / vitals</Button></Link>}
      />

      <div className="space-y-4">
        <Card title="Recorded information">
          <dl className="grid gap-4 sm:grid-cols-2">
            <InfoItem label="Symptoms">{consultation.symptoms?.join(', ')}</InfoItem>
            <InfoItem label="Duration">{consultation.duration}</InfoItem>
            <InfoItem label="Other details">{consultation.symptomNotes}</InfoItem>
            <InfoItem label="Vitals">{vitalsText}</InfoItem>
          </dl>
        </Card>

        {assessment ? (
          <AIResultCard assessment={assessment} />
        ) : (
          <Card title="AI-assisted assessment (optional)">
            <p className="mb-3 text-sm text-slate-600">
              Get decision support to help you review this case. It does not diagnose, and you can continue without it.
            </p>
            <Button onClick={runAssessment} loading={running}>Run assessment</Button>
            <div className="mt-3"><ErrorBox message={aiError} /></div>
          </Card>
        )}
        {assessment && !alreadySent && (
          <Button variant="secondary" size="sm" onClick={runAssessment} loading={running}>Run again</Button>
        )}
        {assessment && <ErrorBox message={aiError} />}

        <Card title="Send to doctor">
          {alreadySent ? (
            <div className="space-y-2 text-sm">
              <p>
                This case has been sent to Dr {consultation.doctor?.name} <Badge value={consultation.status} />
              </p>
              <Link to="/healthworker" className="text-brand-700 hover:underline">Back to dashboard</Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Doctor">
                  <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClass}>
                    <option value="">Select doctor</option>
                    {(doctors.data?.users || []).map((d) => (
                      <option key={d._id} value={d._id}>
                        Dr {d.name}{d.specialization ? ` (${d.specialization})` : ''}{d.facility?.name ? ` · ${d.facility.name}` : ''}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Queue priority (your decision)" hint={assessment ? `AI suggested ${humanize(assessment.priority)}` : undefined}>
                  <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>
                    {PRIORITIES.map((p) => <option key={p} value={p}>{humanize(p)}</option>)}
                  </select>
                </Field>
              </div>
              {assessment && (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} className="mt-0.5 h-4 w-4" />
                  I have reviewed the AI output and chosen the priority above myself.
                </label>
              )}
              <ErrorBox message={sendError} />
              <Button onClick={send} loading={sending} disabled={!doctorId || (assessment && !reviewed)}>
                Send to doctor
              </Button>
              {sent && <p className="text-sm text-green-700">Sent.</p>}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
