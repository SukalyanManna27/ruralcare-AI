import { useState } from 'react';
import aiService from '../services/aiService';
import { formatDateTime, getErrorMessage } from '../utils/format';
import { AIDisclaimer, Button, Card, ErrorBox } from './ui';

// Doctor-facing AI summary. The doctor can always compare it with the original record,
// which the consultation page shows right beside this panel.
export default function AISummaryPanel({ consultationId, summary, onGenerated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const generate = async () => {
    setBusy(true);
    setError('');
    try {
      await aiService.patientSummary(consultationId);
      onGenerated?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="AI patient summary"
      action={
        <Button size="sm" variant="secondary" loading={busy} onClick={generate}>
          {summary ? 'Regenerate' : 'Generate summary'}
        </Button>
      }
    >
      <div className="space-y-3">
        {summary?.text ? (
          <>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">{summary.text}</pre>
            <p className="text-xs text-slate-400">Generated {formatDateTime(summary.generatedAt)}</p>
          </>
        ) : (
          <p className="text-sm text-slate-500">No summary yet. Generate one to see a short overview of this patient&apos;s history.</p>
        )}
        <ErrorBox message={error} />
        <AIDisclaimer />
      </div>
    </Card>
  );
}
