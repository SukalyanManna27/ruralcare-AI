import { formatDateTime } from '../utils/format';
import { AIDisclaimer, Badge, Card } from './ui';

// Shows one AI assessment. Wording stays decision-support only. The disclaimer is always visible.
export default function AIResultCard({ assessment }) {
  if (!assessment) return null;
  return (
    <Card
      title="AI-assisted assessment"
      action={<Badge value={assessment.priority} label={`Suggested priority: ${assessment.priority}`} />}
    >
      <div className="space-y-4 text-sm">
        <p className="text-slate-800">{assessment.summary}</p>

        {assessment.concerningFactors?.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Factors that may need attention</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-800">
              {assessment.concerningFactors.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {assessment.missingInformation?.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Information not yet recorded</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-800">
              {assessment.missingInformation.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {assessment.suggestedNextStep && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested next step</h3>
            <p className="mt-1 text-slate-800">{assessment.suggestedNextStep}</p>
          </div>
        )}

        <AIDisclaimer />
        {assessment.generatedAt && <p className="text-xs text-slate-400">Generated {formatDateTime(assessment.generatedAt)}</p>}
      </div>
    </Card>
  );
}
