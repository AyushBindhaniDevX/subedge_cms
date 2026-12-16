import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  useClients,
  useCreateTask,
  useProjects,
  useSchemas,
  useUpdateTask,
  useWorkspaceUsers,
} from '../../hooks/useOpsData';
import type { TaskRecord } from '../../types/api';
import { Button, Field, Input, Modal, SearchableSelect, Select, Textarea } from '../ui/primitives';

const taskSchema = z.object({
  name: z.string().min(1, 'Task Name is required'),
  clientId: z.string().optional(),
  projectId: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  dueDate: z.string().optional(),
  assignedStaff: z.string().optional(),
  description: z.string().optional(),
  internalNotes: z.string().optional(),
  complete: z.boolean().optional(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export function TaskFormModal({
  open,
  onClose,
  initial,
  defaultProjectId,
}: {
  open: boolean;
  onClose: () => void;
  initial?: TaskRecord | null;
  defaultProjectId?: string;
}) {
  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const { data: users } = useWorkspaceUsers();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();

  const statusOptions = schemas?.tasks?.properties?.['Status']?.options || [];
  const priorityOptions = schemas?.tasks?.properties?.['Priority ']?.options || [];

  const clientOptions = useMemo(
    () => (clientsRes?.items || []).map((c) => ({ value: c.id, label: c.clientName })),
    [clientsRes],
  );

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      name: '',
      clientId: '',
      projectId: defaultProjectId || '',
      status: 'To-Do',
      priority: '',
      dueDate: '',
      assignedStaff: '',
      description: '',
      internalNotes: '',
      complete: false,
    },
  });

  const selectedClientId = watch('clientId');

  const projectOptions = useMemo(() => {
    const all = projectsRes?.items || [];
    const filtered = selectedClientId ? all.filter((p) => p.clientIds.includes(selectedClientId)) : all;
    return filtered.map((p) => ({ value: p.id, label: p.name }));
  }, [projectsRes, selectedClientId]);

  useEffect(() => {
    if (open) {
      reset({
        name: initial?.name || '',
        clientId: initial?.clientIds?.[0] || '',
        projectId: initial?.projectIds?.[0] || defaultProjectId || '',
        status: initial?.status || 'To-Do',
        priority: initial?.priority || '',
        dueDate: initial?.dueDate?.slice(0, 10) || '',
        assignedStaff: '',
        description: initial?.description || '',
        internalNotes: initial?.internalNotes || '',
        complete: initial?.complete || false,
      });
    }
  }, [open, initial, defaultProjectId, reset]);

  const onSubmit = async (values: TaskFormValues) => {
    const payload = {
      name: values.name,
      projectId: values.projectId || null,
      status: values.status || null,
      priority: values.priority || null,
      dueDate: values.dueDate || null,
      assignedStaff: values.assignedStaff || null,
      description: values.description || null,
      internalNotes: values.internalNotes || null,
      complete: Boolean(values.complete),
    };

    if (initial) {
      await updateTask.mutateAsync({ id: initial.id, data: payload });
    } else {
      await createTask.mutateAsync(payload);
    }
    onClose();
  };

  const pending = isSubmitting || createTask.isPending || updateTask.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Task' : 'Add New Task'}
      description="Synced directly with SubEdge CMS Tasks."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Task Name" required error={errors.name?.message}>
          <Input {...register('name')} placeholder="Configure DNS and SSL certificate" />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Client (optional filter)">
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
                  placeholder="Filter by client..."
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

          <Field label="Status">
            <Select {...register('status')}>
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

          <Field label="Due Date">
            <Input {...register('dueDate')} type="date" />
          </Field>

          <Field label="Assigned Staff">
            <Select {...register('assignedStaff')}>
              <option value="">Select staff...</option>
              {(users || []).map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Description">
          <Textarea {...register('description')} rows={2} placeholder="Task details..." />
        </Field>

        <Field label="Internal Notes">
          <Textarea {...register('internalNotes')} rows={2} placeholder="Staff-only notes (not shown to clients)..." />
        </Field>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" {...register('complete')} className="h-4 w-4 rounded border-slate-300 text-sky-600" />
          Mark task as completed
        </label>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : initial ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
