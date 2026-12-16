import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useClients, useCreateBilling, useProjects, useSchemas, useUpdateBilling } from '../../hooks/useOpsData';
import type { BillingRecord } from '../../types/api';
import { Button, Field, Input, Modal, SearchableSelect, Select, Textarea } from '../ui/primitives';

const billingSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  projectId: z.string().optional(),
  invoiceNumber: z.string().min(1, 'Invoice Number is required'),
  billingPeriod: z.string().optional(),
  billingCycle: z.string().optional(),
  amount: z.string().min(1, 'Invoice Amount is required'),
  paymentStatus: z.string().min(1, 'Payment Status is required'),
  invoiceDate: z.string().optional(),
  dueDate: z.string().optional(),
  paymentDate: z.string().optional(),
  nextRenewalDate: z.string().optional(),
  notes: z.string().optional(),
});

type BillingFormValues = z.infer<typeof billingSchema>;

export function BillingFormModal({
  open,
  onClose,
  initial,
  defaultClientId,
}: {
  open: boolean;
  onClose: () => void;
  initial?: BillingRecord | null;
  defaultClientId?: string;
}) {
  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const createBilling = useCreateBilling();
  const updateBilling = useUpdateBilling();

  const cycleOptions = schemas?.billing?.properties?.['Billing Cycle']?.options || [];
  const paymentOptions = schemas?.billing?.properties?.['Payment Status']?.options || [];

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BillingFormValues>({
    resolver: zodResolver(billingSchema),
    defaultValues: {
      clientId: defaultClientId || '',
      projectId: '',
      invoiceNumber: '',
      billingPeriod: '',
      billingCycle: 'Monthly',
      amount: '',
      paymentStatus: 'Pending',
      invoiceDate: '',
      dueDate: '',
      paymentDate: '',
      nextRenewalDate: '',
      notes: '',
    },
  });

  const selectedClientId = watch('clientId');

  const clientOptions = useMemo(
    () => (clientsRes?.items || []).map((c) => ({ value: c.id, label: c.clientName })),
    [clientsRes],
  );

  const projectOptions = useMemo(() => {
    const all = projectsRes?.items || [];
    const filtered = selectedClientId ? all.filter((p) => p.clientIds.includes(selectedClientId)) : all;
    return filtered.map((p) => ({ value: p.id, label: p.name }));
  }, [projectsRes, selectedClientId]);

  useEffect(() => {
    if (open) {
      reset({
        clientId: initial?.clientIds?.[0] || defaultClientId || '',
        projectId: initial?.projectIds?.[0] || '',
        invoiceNumber: initial?.invoiceNumber || '',
        billingPeriod: initial?.billingPeriod || '',
        billingCycle: initial?.billingCycle || cycleOptions[0] || 'Monthly',
        amount: initial?.amount != null ? String(initial.amount) : '',
        paymentStatus: initial?.paymentStatus || paymentOptions[0] || 'Pending',
        invoiceDate: initial?.invoiceDate?.slice(0, 10) || '',
        dueDate: initial?.dueDate?.slice(0, 10) || '',
        paymentDate: '',
        nextRenewalDate: initial?.nextRenewalDate?.slice(0, 10) || '',
        notes: initial?.notes || '',
      });
    }
  }, [open, initial, defaultClientId, reset, cycleOptions, paymentOptions]);

  const onSubmit = async (values: BillingFormValues) => {
    const payload = {
      ...values,
      amount: Number(values.amount),
      projectId: values.projectId || null,
      invoiceDate: values.invoiceDate || null,
      dueDate: values.dueDate || null,
      paymentDate: values.paymentDate || null,
      nextRenewalDate: values.nextRenewalDate || null,
    };

    if (initial) {
      await updateBilling.mutateAsync({ id: initial.id, data: payload });
    } else {
      await createBilling.mutateAsync(payload);
    }
    onClose();
  };

  const pending = isSubmitting || createBilling.isPending || updateBilling.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Billing Record' : 'Record Billing / Invoice'}
      description="Synced directly with SubEdge CMS Billing."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Client" required error={errors.clientId?.message}>
            <Controller
              name="clientId"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  options={clientOptions}
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val);
                    setValue('projectId', '');
                  }}
                  placeholder="Select client..."
                />
              )}
            />
          </Field>

          <Field label="Project">
            <Controller
              name="projectId"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  options={projectOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select project..."
                />
              )}
            />
          </Field>

          <Field label="Invoice Number" required error={errors.invoiceNumber?.message}>
            <Input {...register('invoiceNumber')} placeholder="INV-2026-001" />
          </Field>

          <Field label="Billing Period">
            <Input {...register('billingPeriod')} placeholder="Dec 2026 or Q4 2026" />
          </Field>

          <Field label="Billing Cycle">
            <Select {...register('billingCycle')}>
              <option value="">Select cycle...</option>
              {cycleOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Invoice Amount" required error={errors.amount?.message}>
            <Input {...register('amount')} type="number" step="0.01" placeholder="2500.00" />
          </Field>

          <Field label="Payment Status" required error={errors.paymentStatus?.message}>
            <Select {...register('paymentStatus')}>
              {paymentOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Invoice Date">
            <Input {...register('invoiceDate')} type="date" />
          </Field>

          <Field label="Due Date">
            <Input {...register('dueDate')} type="date" />
          </Field>

          <Field label="Payment Date">
            <Input {...register('paymentDate')} type="date" />
          </Field>

          <Field label="Next Billing / Renewal Date">
            <Input {...register('nextRenewalDate')} type="date" />
          </Field>
        </div>

        <Field label="Notes">
          <Textarea {...register('notes')} rows={2} placeholder="Payment terms, wire reference, or billing notes..." />
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : initial ? 'Save Invoice' : 'Create Invoice'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
