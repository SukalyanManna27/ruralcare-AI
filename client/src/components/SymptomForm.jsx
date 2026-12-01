import { useState } from 'react';
import { COMMON_SYMPTOMS } from '../utils/constants';
import { Field, inputClass } from './ui';

// Symptom picker. It works inside a react-hook-form form: pass the object returned by useForm().
// Form fields used: symptoms (array), symptomNotes, duration.
export default function SymptomForm({ form }) {
  const { register, watch, setValue, formState } = form;
  const [custom, setCustom] = useState('');
  register('symptoms'); // tell the form this field exists (it is set by the buttons below)
  const selected = watch('symptoms') || [];

  const setSymptoms = (list) => setValue('symptoms', list, { shouldDirty: true, shouldValidate: true });
  const has = (name) => selected.some((item) => item.toLowerCase() === name.toLowerCase());
  const toggle = (name) => setSymptoms(has(name) ? selected.filter((item) => item.toLowerCase() !== name.toLowerCase()) : [...selected, name]);

  const addCustom = () => {
    const name = custom.trim();
    if (name && !has(name)) setSymptoms([...selected, name]);
    setCustom('');
  };

  const extras = selected.filter((item) => !COMMON_SYMPTOMS.some((c) => c.toLowerCase() === item.toLowerCase()));

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">Symptoms</legend>
        <div className="flex flex-wrap gap-2">
          {[...COMMON_SYMPTOMS, ...extras].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={has(name)}
              onClick={() => toggle(name)}
              className={`min-h-9 rounded-full border px-3 text-sm ${
                has(name) ? 'border-brand-700 bg-brand-50 font-medium text-brand-700' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {has(name) ? '✓ ' : ''}
              {name}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addCustom();
              }
            }}
            placeholder="Add another symptom"
            className={inputClass}
            aria-label="Add another symptom"
          />
          <button type="button" onClick={addCustom} className="min-h-11 rounded-md border border-slate-300 px-4 text-sm hover:bg-slate-50">
            Add
          </button>
        </div>
        {formState.errors.symptoms && <p role="alert" className="mt-1 text-xs text-red-600">{formState.errors.symptoms.message}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="How long?" hint="e.g. 4 days" className="sm:col-span-1">
          <input {...register('duration')} className={inputClass} placeholder="4 days" />
        </Field>
        <Field label="Other details (free text)" className="sm:col-span-2">
          <textarea {...register('symptomNotes')} rows={2} className={inputClass} placeholder="Describe in your own words" />
        </Field>
      </div>
    </div>
  );
}
