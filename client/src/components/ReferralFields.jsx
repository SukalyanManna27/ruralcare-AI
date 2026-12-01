import facilityService from '../services/facilityService';
import useFetch from '../hooks/useFetch';
import { FACILITY_TYPE_LABELS, PRIORITIES } from '../utils/constants';
import { Field, Loading, inputClass } from './ui';

// Referral inputs that plug into any react-hook-form form.
// `prefix` lets the same fields live inside a bigger form, e.g. prefix="referral" -> referral.department.
// Facilities and departments come from the database. Nothing is invented by the app.
export default function ReferralFields({ form, prefix = '', excludeFacilityId }) {
  const { register, watch, formState } = form;
  const name = (field) => (prefix ? `${prefix}.${field}` : field);
  const errors = (prefix ? formState.errors[prefix] : formState.errors) || {};

  const { data, loading } = useFetch(() => facilityService.list({ active: true }), []);
  const facilities = (data?.facilities || []).filter((facility) => facility._id !== excludeFacilityId);
  const chosenId = watch(name('receivingFacilityId'));
  const chosen = facilities.find((facility) => facility._id === chosenId);

  if (loading) return <Loading text="Loading facilities…" />;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Receiving facility" error={errors.receivingFacilityId?.message}>
        <select className={inputClass} {...register(name('receivingFacilityId'), { required: 'Choose a facility' })}>
          <option value="">Select facility</option>
          {facilities.map((facility) => (
            <option key={facility._id} value={facility._id}>
              {facility.name} ({FACILITY_TYPE_LABELS[facility.type]})
            </option>
          ))}
        </select>
      </Field>

      <Field label="Department" error={errors.department?.message}>
        <select className={inputClass} disabled={!chosen} {...register(name('department'), { required: 'Choose a department' })}>
          <option value="">{chosen ? 'Select department' : 'Choose a facility first'}</option>
          {(chosen?.departments || []).map((department) => (
            <option key={department}>{department}</option>
          ))}
        </select>
      </Field>

      <Field label="Priority">
        <select className={inputClass} {...register(name('priority'))}>
          {PRIORITIES.map((priority) => (
            <option key={priority}>{priority}</option>
          ))}
        </select>
      </Field>

      <Field label="Reason for referral" error={errors.reason?.message} className="sm:col-span-2">
        <textarea rows={2} className={inputClass} {...register(name('reason'), { required: 'Give a reason' })} />
      </Field>

      <Field label="Notes for the receiving facility (optional)" className="sm:col-span-2">
        <textarea rows={2} className={inputClass} {...register(name('notes'))} />
      </Field>
    </div>
  );
}
