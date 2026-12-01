import { useRef, useState } from 'react';
import aiService from '../services/aiService';
import { INPUT_LANGUAGES } from '../utils/constants';
import { getErrorMessage, splitList } from '../utils/format';
import { AIDisclaimer, Button, ErrorBox, Field, inputClass } from './ui';

const SpeechRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

// Optional helper: speak or type a sentence in English/Hindi/Bengali and get suggested
// symptoms + duration. NOTHING is saved here. The health worker edits the suggestion and
// presses "Add to form", and the form itself is only saved when they submit it.
export default function VoiceEntry({ onApply }) {
  const [language, setLanguage] = useState('en');
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [suggestion, setSuggestion] = useState(null); // { symptomsText, duration, notes }
  const recognizer = useRef(null);

  const startListening = () => {
    setError('');
    const recognition = new SpeechRecognition();
    recognition.lang = INPUT_LANGUAGES.find((l) => l.code === language).speech;
    recognition.interimResults = false;
    recognition.onresult = (event) => setText((previous) => `${previous} ${event.results[0][0].transcript}`.trim());
    recognition.onerror = () => setError('Could not hear anything. Please try again or type instead.');
    recognition.onend = () => setListening(false);
    recognizer.current = recognition;
    recognition.start();
    setListening(true);
  };

  const stopListening = () => recognizer.current?.stop();

  const extract = async () => {
    setBusy(true);
    setError('');
    try {
      const { extracted } = await aiService.extract(text, language);
      setSuggestion({
        symptomsText: (extracted.symptoms || []).join(', '),
        duration: extracted.duration || '',
        notes: extracted.notes || '',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const apply = () => {
    onApply({ symptoms: splitList(suggestion.symptomsText), duration: suggestion.duration, notes: suggestion.notes });
    setSuggestion(null);
    setText('');
  };

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-medium text-slate-800">Speak or type to fill in symptoms</p>
      <p className="mt-0.5 text-xs text-slate-500">
        Optional. You will review and confirm everything before it is added. Voice recognition uses your browser&apos;s speech service.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr]">
        <Field label="Language">
          <select value={language} onChange={(event) => setLanguage(event.target.value)} className={inputClass}>
            {INPUT_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="What the patient reports">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={2}
            className={inputClass}
            placeholder="Patient has had fever and cough for four days"
          />
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {SpeechRecognition && (
          <Button variant="secondary" onClick={listening ? stopListening : startListening}>
            {listening ? '■ Stop listening' : '🎤 Speak'}
          </Button>
        )}
        <Button onClick={extract} loading={busy} disabled={text.trim().length < 3}>
          Suggest symptoms
        </Button>
      </div>

      <div className="mt-3">
        <ErrorBox message={error} />
      </div>

      {suggestion && (
        <div className="mt-4 space-y-3 rounded-md border border-slate-200 bg-white p-3">
          <p className="text-sm font-medium">Please check and correct before adding</p>
          <Field label="Symptoms (comma separated)">
            <input value={suggestion.symptomsText} onChange={(e) => setSuggestion({ ...suggestion, symptomsText: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Duration">
            <input value={suggestion.duration} onChange={(e) => setSuggestion({ ...suggestion, duration: e.target.value })} className={inputClass} />
          </Field>
          <AIDisclaimer />
          <div className="flex gap-2">
            <Button onClick={apply}>Confirm and add to form</Button>
            <Button variant="ghost" onClick={() => setSuggestion(null)}>
              Discard
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
