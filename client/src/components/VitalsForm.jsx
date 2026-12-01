import { VITAL_FIELDS, BP_LIMITS } from '../utils/constants';
import { Field, inputClass } from './ui';

// Empty box -> undefined (not recorded), otherwise a number.
const toNumber = (value) => (value === '' || value == null ? undefined : Number(value));

// Vitals inputs for a react-hook-form form. Fields are saved under "vitals.<name>".
// Checks are only for typing mistakes. The app never interprets these numbers clinically.
export default function VitalsForm({ form }) {
  const { register, getValues, formState } = form;
  const errors = formState.errors.vitals || {};

  const rangeRules = (label, min, max) => ({
    setValueAs: toNumber,
    validate: (value) =>
      value === undefined || (!Number.isNaN(value) && value >= min && value <= max) || `${label} should be between ${min} and ${max}`,
  });

  // Blood pressure needs both numbers or neither.
  const bpPair = (otherName) => (value) => {
    const other = getValues(`vitals.${otherName}`);
    return (value === undefined) === (other === undefined) || 'Enter both blood pressure values';
  };

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {VITAL_FIELDS.slice(0, 1).map((vital) => (
        <VitalInput key={vital.name} vital={vital} register={register} rules={rangeRules(vital.label, vital.min, vital.max)} error={errors[vital.name]} />
      ))}

      <Field label="Blood pressure (mmHg)" error={errors.systolic?.message || errors.diastolic?.message}>
        <div className="flex items-center gap-1">
          <input
            type="number"
            inputMode="numeric"
            placeholder="120"
            aria-label="Systolic"
            className={inputClass}
            {...register('vitals.systolic', {
              ...rangeRules('Systolic', BP_LIMITS.systolic.min, BP_LIMITS.systolic.max),
              validate: (value) =>
                rangeRules('Systolic', BP_LIMITS.systolic.min, BP_LIMITS.systolic.max).validate(value) === true
                  ? bpPair('diastolic')(value)
                  : `Systolic should be between ${BP_LIMITS.systolic.min} and ${BP_LIMITS.systolic.max}`,
            })}
          />
          <span className="text-slate-400">/</span>
          <input
            type="number"
            inputMode="numeric"
            placeholder="80"
            aria-label="Diastolic"
            className={inputClass}
            {...register('vitals.diastolic', rangeRules('Diastolic', BP_LIMITS.diastolic.min, BP_LIMITS.diastolic.max))}
          />
        </div>
      </Field>

      {VITAL_FIELDS.slice(1).map((vital) => (
        <VitalInput key={vital.name} vital={vital} register={register} rules={rangeRules(vital.label, vital.min, vital.max)} error={errors[vital.name]} />
      ))}
    </div>
  );
}

function VitalInput({ vital, register, rules, error }) {
  return (
    <Field label={`${vital.label} (${vital.unit})`} error={error?.message}>
      <input type="number" inputMode="decimal" step={vital.step} className={inputClass} {...register(`vitals.${vital.name}`, rules)} />
    </Field>
  );
}
