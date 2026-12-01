import { Link } from 'react-router-dom';
import { formatDate, patientSummaryLine } from '../utils/format';
import { Badge } from './ui';

// One row in a list of consultations (dashboards, patient history).
export default function ConsultationCard({ consultation, to, showPatient = true }) {
  const symptoms = consultation.symptoms?.join(', ') || consultation.symptomNotes || 'No symptoms recorded';
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        {showPatient && consultation.patient && (
          <p className="text-sm font-semibold text-slate-900">
            {consultation.patient.name}{' '}
            <span className="font-normal text-slate-500">{patientSummaryLine(consultation.patient)}</span>
          </p>
        )}
        <p className="truncate text-sm text-slate-700">{symptoms}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {formatDate(consultation.visitDate)}
          {consultation.duration ? ` · ${consultation.duration}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {consultation.status === 'WAITING' && <Badge value={consultation.queuePriority} />}
        <Badge value={consultation.doctorDecision?.decision || consultation.status} />
      </div>
    </div>
  );
  const base = 'block rounded-lg border border-slate-200 bg-white p-4';
  return to ? (
    <Link to={to} className={`${base} hover:border-brand-600`}>
      {content}
    </Link>
  ) : (
    <div className={base}>{content}</div>
  );
}
