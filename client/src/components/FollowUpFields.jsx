import userService from '../services/userService';
import useFetch from '../hooks/useFetch';
import { todayInputValue } from '../utils/format';
import { Field, Loading, inputClass } from './ui';

// Follow-up inputs that plug into any react-hook-form form (see ReferralFields for `prefix`).
export default function FollowUpFields({ form, prefix = '' }) {
  const { register, formState } = form;
  const name = (field) => (prefix ? `${prefix}.${field}` : field);
  const errors = (prefix ? formState.errors[prefix] : formState.errors) || {};

  const { data, loading } = useFetch(() => userService.staff({ role: 'HEALTH_WORKER' }), []);
  if (loading) return <Loading text="Loading health workers…" />;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Follow-up date" error={errors.dueDate?.message}>
        <input
          type="date"
          min={todayInputValue()}
          className={inputClass}
          {...register(name('dueDate'), { required: 'Choose a date' })}
        />
      </Field>
      <Field label="Assigned health worker" error={errors.assignedHealthWorkerId?.message}>
        <select className={inputClass} {...register(name('assignedHealthWorkerId'), { required: 'Choose a health worker' })}>
          <option value="">Select</option>
          {(data?.users || []).map((worker) => (
            <option key={worker._id} value={worker._id}>
              {worker.name}
              {worker.facility?.name ? ` · ${worker.facility.name}` : ''}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Reason" error={errors.reason?.message} className="sm:col-span-2">
        <input className={inputClass} {...register(name('reason'), { required: 'Give a reason' })} />
      </Field>
      <Field label="Instructions for the health worker (optional)" className="sm:col-span-2">
        <textarea rows={2} className={inputClass} {...register(name('instructions'))} />
      </Field>
    </div>
  );
}
