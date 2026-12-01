import { useState } from 'react';
import { useForm } from 'react-hook-form';
import facilityService from '../../services/facilityService';
import useFetch from '../../hooks/useFetch';
import { Badge, Button, Card, EmptyState, ErrorBox, Field, Loading, Modal, PageHeader, inputClass } from '../../components/ui';
import { FACILITY_TYPE_LABELS } from '../../utils/constants';
import { getErrorMessage, splitList } from '../../utils/format';

export default function Facilities() {
  const { data, loading, error, reload } = useFetch(() => facilityService.list({}), []);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, facility = edit

  return (
    <>
      <PageHeader title="Facilities" actions={<Button onClick={() => setEditing({})}>Add facility</Button>} />
      <ErrorBox message={error} onRetry={reload} />
      {loading && <Loading />}
      {data && data.facilities.length === 0 && <EmptyState title="No facilities yet" />}
      <div className="grid gap-3 lg:grid-cols-2">
        {data?.facilities.map((f) => (
          <Card key={f._id} title={f.name} action={<Badge value={f.isActive ? 'COMPLETED' : 'CANCELLED'} label={f.isActive ? 'Active' : 'Inactive'} />}>
            <p className="text-sm text-slate-700">{FACILITY_TYPE_LABELS[f.type]}</p>
            <p className="text-xs text-slate-500">{[f.location?.village, f.location?.district, f.location?.state].filter(Boolean).join(', ')}</p>
            <p className="mt-2 text-xs text-slate-500">Departments: {f.departments?.join(', ') || '-'}</p>
            <p className="text-xs text-slate-500">Services: {f.services?.join(', ') || '-'}</p>
            <Button size="sm" variant="secondary" className="mt-3" onClick={() => setEditing(f)}>Edit</Button>
          </Card>
        ))}
      </div>
      {editing && (
        <Modal title={editing._id ? 'Edit facility' : 'Add facility'} onClose={() => setEditing(null)}>
          <FacilityForm facility={editing} onSaved={() => { setEditing(null); reload(); }} />
        </Modal>
      )}
    </>
  );
}

function FacilityForm({ facility, onSaved }) {
  const isEdit = Boolean(facility._id);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      type: 'PHC', isActive: true, ...facility,
      departments: (facility.departments || []).join(', '),
      services: (facility.services || []).join(', '),
    },
  });

  const submit = async (v) => {
    setError('');
    const payload = {
      name: v.name, type: v.type, isActive: Boolean(v.isActive),
      location: v.location,
      departments: splitList(v.departments), services: splitList(v.services),
      contact: { phone: v.contact?.phone || '', email: v.contact?.email || '' },
    };
    try {
      if (isEdit) await facilityService.update(facility._id, payload);
      else await facilityService.create(payload);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Facility name" error={errors.name?.message} className="sm:col-span-2">
        <input className={inputClass} {...register('name', { required: 'Name is required' })} />
      </Field>
      <Field label="Type">
        <select className={inputClass} {...register('type')}>
          {Object.entries(FACILITY_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </Field>
      <Field label="Village / town"><input className={inputClass} {...register('location.village')} /></Field>
      <Field label="District" error={errors.location?.district?.message}>
        <input className={inputClass} {...register('location.district', { required: 'District is required' })} />
      </Field>
      <Field label="State" error={errors.location?.state?.message}>
        <input className={inputClass} {...register('location.state', { required: 'State is required' })} />
      </Field>
      <Field label="Departments" hint="Separate with commas" className="sm:col-span-2">
        <input className={inputClass} {...register('departments')} placeholder="General Medicine, Paediatrics" />
      </Field>
      <Field label="Services" hint="Separate with commas" className="sm:col-span-2">
        <input className={inputClass} {...register('services')} placeholder="Laboratory, X-ray" />
      </Field>
      <Field label="Phone"><input type="tel" className={inputClass} {...register('contact.phone')} /></Field>
      <Field label="Email"><input type="email" className={inputClass} {...register('contact.email')} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" className="h-4 w-4" {...register('isActive')} /> Active (can receive referrals)
      </label>
      <div className="space-y-3 sm:col-span-2">
        <ErrorBox message={error} />
        <Button type="submit" loading={isSubmitting}>{isEdit ? 'Save changes' : 'Add facility'}</Button>
      </div>
    </form>
  );
}
