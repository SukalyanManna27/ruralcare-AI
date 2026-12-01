import { useForm } from 'react-hook-form';
import { splitList, todayInputValue } from '../utils/format';
import { Button, Field, inputClass } from './ui';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Convert a saved patient (arrays, ISO dates) into plain form values.
function toFormValues(patient) {
  if (!patient) return { gender: 'MALE', bloodGroup: '' };
  return {
    ...patient,
    dateOfBirth: patient.dateOfBirth?.slice(0, 10),
    allergies: (patient.allergies || []).join(', '),
    currentMedications: (patient.currentMedications || []).join(', '),
  };
}

// Used for both "register patient" and "edit patient".
export default function PatientForm({ patient, onSubmit, submitLabel = 'Save patient', loading }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: toFormValues(patient) });

  const submit = (values) =>
    onSubmit({
      name: values.name,
      dateOfBirth: values.dateOfBirth,
      gender: values.gender,
      phone: values.phone || '',
      address: values.address,
      emergencyContact: values.emergencyContact,
      bloodGroup: values.bloodGroup || '',
      allergies: splitList(values.allergies),
      currentMedications: splitList(values.currentMedications),
    });

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6" noValidate>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Basic information</legend>
        <Field label="Full name" error={errors.name?.message} className="sm:col-span-2">
          <input className={inputClass} {...register('name', { required: 'Name is required' })} />
        </Field>
        <Field label="Date of birth" error={errors.dateOfBirth?.message}>
          <input type="date" max={todayInputValue()} className={inputClass} {...register('dateOfBirth', { required: 'Date of birth is required' })} />
        </Field>
        <Field label="Gender" error={errors.gender?.message}>
          <select className={inputClass} {...register('gender', { required: true })}>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
        </Field>
        <Field label="Blood group (optional)">
          <select className={inputClass} {...register('bloodGroup')}>
            <option value="">Not known</option>
            {BLOOD_GROUPS.map((group) => (
              <option key={group}>{group}</option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Contact</legend>
        <Field label="Phone" error={errors.phone?.message}>
          <input type="tel" className={inputClass} {...register('phone', { pattern: { value: /^[+\d][\d\s-]{6,15}$/, message: 'Enter a valid phone number' } })} />
        </Field>
        <Field label="Village / town">
          <input className={inputClass} {...register('address.village')} />
        </Field>
        <Field label="District">
          <input className={inputClass} {...register('address.district')} />
        </Field>
        <Field label="State">
          <input className={inputClass} {...register('address.state')} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Emergency contact</legend>
        <Field label="Name">
          <input className={inputClass} {...register('emergencyContact.name')} />
        </Field>
        <Field label="Phone">
          <input type="tel" className={inputClass} {...register('emergencyContact.phone')} />
        </Field>
        <Field label="Relation">
          <input className={inputClass} {...register('emergencyContact.relation')} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Health information</legend>
        <Field label="Allergies" hint="Separate with commas">
          <input className={inputClass} {...register('allergies')} placeholder="Penicillin, peanuts" />
        </Field>
        <Field label="Current medications" hint="Separate with commas">
          <input className={inputClass} {...register('currentMedications')} />
        </Field>
      </fieldset>

      <Button type="submit" loading={loading}>
        {submitLabel}
      </Button>
    </form>
  );
}
