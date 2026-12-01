import { Link } from 'react-router-dom';
import { patientSummaryLine } from '../utils/format';

export default function PatientCard({ patient, to, children }) {
  const place = [patient.address?.village, patient.address?.district].filter(Boolean).join(', ');
  const body = (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900">{patient.name}</p>
        <p className="text-xs text-slate-500">
          {patientSummaryLine(patient)} · {patient.patientCode}
        </p>
        {(patient.phone || place) && (
          <p className="mt-0.5 truncate text-xs text-slate-500">{[patient.phone, place].filter(Boolean).join(' · ')}</p>
        )}
      </div>
      {children}
    </div>
  );

  const base = 'block rounded-lg border border-slate-200 bg-white p-4';
  return to ? (
    <Link to={to} className={`${base} hover:border-brand-600`}>
      {body}
    </Link>
  ) : (
    <div className={base}>{body}</div>
  );
}
