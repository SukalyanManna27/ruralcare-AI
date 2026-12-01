import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME } from '../../utils/constants';
import { getErrorMessage } from '../../utils/format';
import { Button, ErrorBox, Field, inputClass } from '../../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;

  const submit = async (values) => {
    setError('');
    try {
      const loggedIn = await login(values);
      // Go back to the page they wanted, but only if it belongs to their role.
      const wanted = location.state?.from?.pathname;
      const home = ROLE_HOME[loggedIn.role];
      navigate(wanted?.startsWith(home) ? wanted : home, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold text-brand-700">RuralCare</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">Healthcare access and referral platform</p>

        <form onSubmit={handleSubmit(submit)} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5" noValidate>
          <Field label="Email" error={errors.email?.message}>
            <input type="email" autoComplete="username" className={inputClass} {...register('email', { required: 'Enter your email' })} />
          </Field>
          <Field label="Password" error={errors.password?.message}>
            <input type="password" autoComplete="current-password" className={inputClass} {...register('password', { required: 'Enter your password' })} />
          </Field>
          <ErrorBox message={error} />
          <Button type="submit" loading={isSubmitting} className="w-full">
            Log in
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-500">
          Patient and new here?{' '}
          <Link to="/register" className="font-medium text-brand-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
