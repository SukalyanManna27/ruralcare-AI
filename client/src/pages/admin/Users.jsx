import { useState } from 'react';
import { useForm } from 'react-hook-form';
import facilityService from '../../services/facilityService';
import userService from '../../services/userService';
import useFetch from '../../hooks/useFetch';
import { Badge, Button, ErrorBox, Field, Loading, Modal, PageHeader, inputClass } from '../../components/ui';
import { ROLE_LABELS } from '../../utils/constants';
import { getErrorMessage } from '../../utils/format';

export default function Users() {
  const [role, setRole] = useState('');
  const [creating, setCreating] = useState(false);
  const [rowError, setRowError] = useState('');
  const { data, loading, error, reload } = useFetch(() => userService.list(role ? { role } : {}), [role]);

  const toggleActive = async (user) => {
    setRowError('');
    try {
      await userService.update(user._id, { isActive: !user.isActive });
      reload();
    } catch (err) {
      setRowError(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Create and manage doctors, health workers and administrators"
        actions={
          <>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={`${inputClass} w-44`} aria-label="Filter by role">
              <option value="">All roles</option>
              {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <Button onClick={() => setCreating(true)}>Add user</Button>
          </>
        }
      />
      <ErrorBox message={error || rowError} onRetry={reload} />
      {loading && <Loading />}
      {data && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-2">Name</th><th className="px-4 py-2">Role</th><th className="px-4 py-2">Facility</th><th className="px-4 py-2">Status</th><th className="px-4 py-2" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-2"><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></td>
                  <td className="px-4 py-2">{ROLE_LABELS[u.role]}</td>
                  <td className="px-4 py-2">{u.facility?.name || '-'}</td>
                  <td className="px-4 py-2"><Badge value={u.isActive ? 'COMPLETED' : 'CANCELLED'} label={u.isActive ? 'Active' : 'Deactivated'} /></td>
                  <td className="px-4 py-2 text-right">
                    <Button size="sm" variant="secondary" onClick={() => toggleActive(u)}>{u.isActive ? 'Deactivate' : 'Activate'}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {creating && (
        <Modal title="Add user" onClose={() => setCreating(false)}>
          <UserForm onSaved={() => { setCreating(false); reload(); }} />
        </Modal>
      )}
    </>
  );
}

function UserForm({ onSaved }) {
  const [error, setError] = useState('');
  const facilities = useFetch(() => facilityService.list({}), []);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { role: 'HEALTH_WORKER' } });
  const role = watch('role');

  const submit = async (values) => {
    setError('');
    const payload = { ...values };
    ['phone', 'facility', 'specialization'].forEach((key) => !payload[key] && delete payload[key]);
    if (role !== 'DOCTOR') delete payload.specialization;
    try {
      await userService.create(payload);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Full name" error={errors.name?.message} className="sm:col-span-2">
        <input className={inputClass} {...register('name', { required: 'Name is required' })} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <input type="email" className={inputClass} {...register('email', { required: 'Email is required' })} />
      </Field>
      <Field label="Temporary password" error={errors.password?.message} hint="At least 8 characters">
        <input type="password" autoComplete="new-password" className={inputClass} {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Use at least 8 characters' } })} />
      </Field>
      <Field label="Role">
        <select className={inputClass} {...register('role')}>
          <option value="HEALTH_WORKER">Health worker</option>
          <option value="DOCTOR">Doctor</option>
          <option value="ADMIN">Administrator</option>
        </select>
      </Field>
      <Field label="Facility">
        <select className={inputClass} {...register('facility')}>
          <option value="">None</option>
          {(facilities.data?.facilities || []).map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
        </select>
      </Field>
      {role === 'DOCTOR' && (
        <Field label="Specialization"><input className={inputClass} {...register('specialization')} /></Field>
      )}
      <Field label="Phone (optional)"><input type="tel" className={inputClass} {...register('phone')} /></Field>
      <div className="space-y-3 sm:col-span-2">
        <ErrorBox message={error} />
        <Button type="submit" loading={isSubmitting}>Create user</Button>
      </div>
    </form>
  );
}
