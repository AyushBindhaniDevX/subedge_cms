import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  useClients,
  useCreateOperation,
  useProjects,
  useSchemas,
  useTasks,
  useUpdateOperation,
  useWorkspaceUsers,
} from '../../hooks/useOpsData';
import type { OperationRecord } from '../../types/api';
import { Button, Field, Input, Modal, SearchableSelect, Select, Textarea } from '../ui/primitives';

const staffUpdateSchema = z.object({
  updateType: z.string().min(1, 'Update Type is required'),
  clientId: z.string().optional(),
  projectId: z.string().optional(),
  relatedTaskId: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  details: z.string().optional(),
  currentStatus: z.string().optional(),
  priority: z.string().optional(),
  nextAction: z.string().optional(),
  followUpDate: z.string().optional(),
  staffMemberId: z.string().optional(),
  attachmentUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  clientVisibleUpdate: z.string().optional(),
  internalNotes: z.string().optional(),
});

type StaffUpdateValues = z.infer<typeof staffUpdateSchema>;

export function StaffUpdateFormModal({
  open,
  onClose,
  initial,
  defaultUpdateType,
  defaultClientId,
  defaultProjectId,
}: {
  open: boolean;
  onClose: () => void;
  initial?: OperationRecord | null;
  defaultUpdateType?: string;
  defaultClientId?: string;
  defaultProjectId?: string;
}) {
  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const { data: tasksRes } = useTasks();
  const { data: users } = useWorkspaceUsers();
  const createOp = useCreateOperation();
  const updateOp = useUpdateOperation();

  const updateTypeOptions = schemas?.operations?.properties?.['Update Type']?.options || [];
  const statusOptions = schemas?.operations?.properties?.['Current Status']?.options || [];
  const priorityOptions = schemas?.operations?.properties?.['Priority']?.options || [];

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StaffUpdateValues>({
    resolver: zodResolver(staffUpdateSchema),
    defaultValues: {
      updateType: defaultUpdateType || 'Task Progress',
      clientId: defaultClientId || '',
      projectId: defaultProjectId || '',
      relatedTaskId: '',
      title: '',
      details: '',
      currentStatus: 'Open',
      priority: 'Medium',
      nextAction: '',
      followUpDate: '',
      staffMemberId: '',
      attachmentUrl: '',
      clientVisibleUpdate: '',
      internalNotes: '',
    },
  });

  const selectedClientId = watch('clientId');
  const selectedProjectId = watch('projectId');

  const clientOptions = useMemo(
    () => (clientsRes?.items || []).map((c) => ({ value: c.id, label: c.clientName })),
    [clientsRes],
  );

  // Filtered by selected client
  const projectOptions = useMemo(() => {
    const all = projectsRes?.items || [];
    const filtered = selectedClientId ? all.filter((p) => p.clientIds.includes(selectedClientId)) : all;
    return filtered.map((p) => ({ value: p.id, label: p.name }));
  }, [projectsRes, selectedClientId]);

  // Filtered by selected project
  const taskOptions = useMemo(() => {
    const all = tasksRes?.items || [];
    const filtered = selectedProjectId ? all.filter((t) => t.projectIds.includes(selectedProjectId)) : all;
    return filtered.map((t) => ({ value: t.id, label: t.name }));
  }, [tasksRes, selectedProjectId]);

  useEffect(() => {
    if (open) {
      reset({
        updateType: initial?.updateType || defaultUpdateType || updateTypeOptions[0] || 'Task Progress',
        clientId: initial?.clientIds?.[0] || defaultClientId || '',
        projectId: initial?.projectIds?.[0] || defaultProjectId || '',
        relatedTaskId: initial?.relatedTaskIds?.[0] || '',
        title: initial?.title || '',
        details: initial?.details || '',
        currentStatus: initial?.currentStatus || statusOptions[0] || 'Open',
        priority: initial?.priority || 'Medium',
        nextAction: initial?.nextAction || '',
        followUpDate: initial?.followUpDate?.slice(0, 10) || '',
        staffMemberId: initial?.staffMembers?.[0]?.id || '',
        attachmentUrl: initial?.attachments?.[0]?.url || '',
        clientVisibleUpdate: '',
        internalNotes: '',
      });
    }
  }, [open, initial, defaultUpdateType, defaultClientId, defaultProjectId, reset, updateTypeOptions, statusOptions]);

  const onSubmit = async (values: StaffUpdateValues) => {
    const payload = {
      title: values.title,
      updateType: values.updateType,
      clientId: values.clientId || null,
      projectId: values.projectId || null,
      relatedTaskId: values.relatedTaskId || null,
      details: values.details || null,
      currentStatus: values.currentStatus || null,
      priority: values.priority || null,
      nextAction: values.nextAction || null,
      followUpDate: values.followUpDate || null,
      staffMemberIds: values.staffMemberId ? [values.staffMemberId] : [],
      attachmentUrl: values.attachmentUrl || null,
      clientVisibleUpdate: values.clientVisibleUpdate || null,
      internalNotes: values.internalNotes || null,
    };

    if (initial) {
      await updateOp.mutateAsync({ id: initial.id, data: payload });
    } else {
      await createOp.mutateAsync(payload);
    }
    onClose();
  };

  const pending = isSubmitting || createOp.isPending || updateOp.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Operations Update / Ticket' : 'Staff Progress & Issue Update'}
      description="Unified operations log and support ticket form."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Update Type" required error={errors.updateType?.message}>
            <Select {...register('updateType')}>
              {updateTypeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Client">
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
                    setValue('relatedTaskId', '');
                  }}
                  placeholder="Select client..."
                />
              )}
            />
          </Field>

          <Field label="Project (filtered by client)">
            <Controller
              name="projectId"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  options={projectOptions}
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val);
                    setValue('relatedTaskId', '');
                  }}
                  placeholder={selectedClientId ? 'Select client project...' : 'Select project...'}
                />
              )}
            />
          </Field>

          <Field label="Related Task (filtered by project)">
            <Controller
              name="relatedTaskId"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  options={taskOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={selectedProjectId ? 'Select project task...' : 'Select related task...'}
                />
              )}
            />
          </Field>
        </div>

        <Field label="Title" required error={errors.title?.message}>
          <Input {...register('title')} placeholder="e.g., API webhook timeout on production checkout" />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Current Status">
            <Select {...register('currentStatus')}>
              <option value="">Select status...</option>
              {statusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Priority">
            <Select {...register('priority')}>
              <option value="">Select priority...</option>
              {priorityOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Follow-up Date">
            <Input {...register('followUpDate')} type="date" />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Staff Member">
            <Select {...register('staffMemberId')}>
              <option value="">Assign staff member...</option>
              {(users || []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Attachment URL" error={errors.attachmentUrl?.message}>
            <Input {...register('attachmentUrl')} placeholder="https://..." />
          </Field>
        </div>

        <Field label="Details">
          <Textarea {...register('details')} rows={2} placeholder="Technical details, context, or progress summary..." />
        </Field>

        <Field label="Next Action">
          <Input {...register('nextAction')} placeholder="Next step and owner..." />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Client-Visible Update">
            <Textarea
              {...register('clientVisibleUpdate')}
              rows={2}
              placeholder="Safe summary for client portal views..."
            />
          </Field>
          <Field label="Internal Notes (Staff Only)">
            <Textarea
              {...register('internalNotes')}
              rows={2}
              placeholder="Private staff notes (hidden from client views)..."
            />
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Submitting...' : initial ? 'Save Update' : 'Submit Update'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
