import { useState } from 'react';
import { useForm } from 'react-hook-form';
import referralService from '../services/referralService';
import { getErrorMessage } from '../utils/format';
import ReferralFields from './ReferralFields';
import { Button, ErrorBox } from './ui';

// Stand-alone referral form (used in a modal on the health worker's patient page).
// The doctor's consultation page uses <ReferralFields /> inside its own form instead.
export default function ReferralForm({ patientId, consultationId, onCreated }) {
  const form = useForm({ defaultValues: { priority: 'NORMAL' } });
  const [error, setError] = useState('');

  const submit = async (values) => {
    setError('');
    try {
      await referralService.create({ ...values, patientId, ...(consultationId ? { consultationId } : {}) });
      onCreated?.();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
      <ReferralFields form={form} />
      <ErrorBox message={error} />
      <Button type="submit" loading={form.formState.isSubmitting}>
        Create referral
      </Button>
    </form>
  );
}
