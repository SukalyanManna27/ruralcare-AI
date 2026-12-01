import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME } from '../../utils/constants';
import { getErrorMessage, todayInputValue } from '../../utils/format';
import { Button, ErrorBox, Field, inputClass } from '../../components/ui';

// Public registration is for PATIENTS only. Staff accounts are created by an administrator.
export default function Register() {
  const { user, register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { gender: 'MALE' } });

  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;

  const submit = async (values) => {
    setError('');
    const payload = { ...values };
    if (!payload.patientCode) delete payload.patientCode;
    if (!payload.phone) delete payload.phone;
    try {
      const created = await registerAccount(payload);
      navigate(ROLE_HOME[created.role], { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg">
        <h1 className="text-2xl font-semibold text-brand-700">Create patient account</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">Staff accounts are created by your facility administrator.</p>

        <form onSubmit={handleSubmit(submit)} className="grid gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-2" noValidate>
          <Field label="Full name" error={errors.name?.message} className="sm:col-span-2">
            <input className={inputClass} {...register('name', { required: 'Enter your name' })} />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <input type="email" className={inputClass} {...register('email', { required: 'Enter your email' })} />
          </Field>
          <Field label="Phone (optional)" error={errors.phone?.message}>
            <input type="tel" className={inputClass} {...register('phone', { pattern: { value: /^[+\d][\d\s-]{6,15}$/, message: 'Enter a valid phone number' } })} />
          </Field>
          <Field label="Date of birth" error={errors.dateOfBirth?.message}>
            <input type="date" max={todayInputValue()} className={inputClass} {...register('dateOfBirth', { required: 'Enter your date of birth' })} />
          </Field>
          <Field label="Gender">
            <select className={inputClass} {...register('gender')}>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </Field>
          <Field label="Password" error={errors.password?.message}>
            <input type="password" autoComplete="new-password" className={inputClass} {...register('password', { required: 'Choose a password', minLength: { value: 8, message: 'Use at least 8 characters' } })} />
          </Field>
          <Field label="Patient code (optional)" hint="If a health worker already registered you, enter the code they gave you (e.g. RC-3FA9C1) to see your existing records.">
            <input className={inputClass} {...register('patientCode')} />
          </Field>
          <div className="space-y-3 sm:col-span-2">
            <ErrorBox message={error} />
            <Button type="submit" loading={isSubmitting} className="w-full">
              Create account
            </Button>
          </div>
        </form>

        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
