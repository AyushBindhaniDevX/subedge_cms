import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateClient, useSchemas, useUpdateClient } from '../../hooks/useOpsData';
import type { ClientRecord } from '../../types/api';
import { Button, Field, Input, Modal, Select, Textarea } from '../ui/primitives';

const clientSchema = z.object({
  clientName: z.string().min(1, 'Client Name is required'),
  companyName: z.string().optional(),
  contactPerson: z.string().optional(),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  processStatus: z.string().optional(),
  paymentStatus: z.string().optional(),
  billingCycle: z.string().optional(),
  amount: z.string().optional(),
  nextRenewalDate: z.string().optional(),
  notes: z.string().optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

export function ClientFormModal({
  open,
  onClose,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  initial?: ClientRecord | null;
}) {
  const { data: schemas } = useSchemas();
  const createClient = useCreateClient();
  const updateClient = useUpdateClient();

  const statusOptions = schemas?.clients?.properties?.['Process Status']?.options || [];
  const billingCycleOptions = schemas?.clients?.properties?.['Billing Cycle']?.options || [];
  const paymentStatusOptions = schemas?.clients?.properties?.['Payment Status ']?.options || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      clientName: '',
      companyName: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
      processStatus: '',
      paymentStatus: '',
      billingCycle: '',
      amount: '',
      nextRenewalDate: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        clientName: initial?.clientName || '',
        companyName: initial?.companyName || '',
        contactPerson: initial?.contactPerson || '',
        email: initial?.email || '',
        phone: initial?.phone || '',
        address: initial?.address || '',
        processStatus: initial?.processStatus || '',
        paymentStatus: initial?.paymentStatus || '',
        billingCycle: initial?.billingCycle || '',
        amount: initial?.amount != null ? String(initial.amount) : '',
        nextRenewalDate: initial?.nextRenewalDate?.slice(0, 10) || '',
        notes: initial?.notes || '',
      });
    }
  }, [open, initial, reset]);

  const onSubmit = async (values: ClientFormValues) => {
    const payload = {
      ...values,
      amount: values.amount ? Number(values.amount) : null,
      nextRenewalDate: values.nextRenewalDate || null,
      processStatus: values.processStatus || null,
      paymentStatus: values.paymentStatus || null,
      billingCycle: values.billingCycle || null,
    };

    if (initial) {
      await updateClient.mutateAsync({ id: initial.id, data: payload });
    } else {
      await createClient.mutateAsync(payload);
    }
    onClose();
  };

  const pending = isSubmitting || createClient.isPending || updateClient.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Client' : 'Add New Client'}
      description="Synced directly with SubEdge CMS Client Directory."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Client Name" required error={errors.clientName?.message}>
            <Input {...register('clientName')} placeholder="Acme Corp" />
          </Field>
          <Field label="Company Name" error={errors.companyName?.message}>
            <Input {...register('companyName')} placeholder="Acme Industries Ltd." />
          </Field>
          <Field label="Contact Person" error={errors.contactPerson?.message}>
            <Input {...register('contactPerson')} placeholder="Jane Doe" />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input {...register('email')} type="email" placeholder="jane@acme.com" />
          </Field>
          <Field label="Phone" error={errors.phone?.message}>
            <Input {...register('phone')} placeholder="+1 (555) 123-4567" />
          </Field>
          <Field label="Client Status" error={errors.processStatus?.message}>
            <Select {...register('processStatus')}>
              <option value="">Select status...</option>
              {statusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Billing Cycle" error={errors.billingCycle?.message}>
            <Select {...register('billingCycle')}>
              <option value="">Select cycle...</option>
              {billingCycleOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Payment Status" error={errors.paymentStatus?.message}>
            <Select {...register('paymentStatus')}>
              <option value="">Select payment status...</option>
              {paymentStatusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Retainer / Amount" error={errors.amount?.message}>
            <Input {...register('amount')} type="number" step="0.01" placeholder="0.00" />
          </Field>
          <Field label="Next Renewal Date" error={errors.nextRenewalDate?.message}>
            <Input {...register('nextRenewalDate')} type="date" />
          </Field>
        </div>

        <Field label="Address" error={errors.address?.message}>
          <Input {...register('address')} placeholder="123 Market St, San Francisco, CA" />
        </Field>

        <Field label="Notes" error={errors.notes?.message}>
          <Textarea {...register('notes')} rows={3} placeholder="Onboarding notes, preferences, or context..." />
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : initial ? 'Save Changes' : 'Create Client'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
