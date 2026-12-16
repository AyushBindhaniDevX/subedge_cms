import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useClients, useCreateProject, useSchemas, useUpdateProject, useWorkspaceUsers } from '../../hooks/useOpsData';
import type { ProjectRecord } from '../../types/api';
import { Button, Field, Input, Modal, SearchableSelect, Select, Textarea } from '../ui/primitives';

const projectSchema = z.object({
  name: z.string().min(1, 'Project Name is required'),
  clientId: z.string().min(1, 'Client is required'),
  description: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  assignedStaff: z.string().optional(),
});

type ProjectFormValues = z.infer<typeof projectSchema>;

export function ProjectFormModal({
  open,
  onClose,
  initial,
  defaultClientId,
}: {
  open: boolean;
  onClose: () => void;
  initial?: ProjectRecord | null;
  defaultClientId?: string;
}) {
  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: users } = useWorkspaceUsers();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();

  const statusOptions = schemas?.projects?.properties?.['Status']?.options || [];
  const priorityOptions = schemas?.projects?.properties?.['Priority ']?.options || [];

  const clientOptions = useMemo(
    () => (clientsRes?.items || []).map((c) => ({ value: c.id, label: c.clientName, sublabel: c.email || undefined })),
    [clientsRes],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      clientId: defaultClientId || '',
      description: '',
      startDate: '',
      endDate: '',
      status: '',
      priority: '',
      assignedStaff: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: initial?.name || '',
        clientId: initial?.clientIds?.[0] || defaultClientId || '',
        description: initial?.description || '',
        startDate: initial?.startDate?.slice(0, 10) || '',
        endDate: initial?.endDate?.slice(0, 10) || '',
        status: initial?.status || '',
        priority: initial?.priority || '',
        assignedStaff: '',
      });
    }
  }, [open, initial, defaultClientId, reset]);

  const onSubmit = async (values: ProjectFormValues) => {
    const payload = {
      ...values,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
      status: values.status || null,
      priority: values.priority || null,
    };

    if (initial) {
      await updateProject.mutateAsync({ id: initial.id, data: payload });
    } else {
      await createProject.mutateAsync(payload);
    }
    onClose();
  };

  const pending = isSubmitting || createProject.isPending || updateProject.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Project' : 'Add New Project'}
      description="Linked to your SubEdge CMS Projects & Clients."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Project Name" required error={errors.name?.message}>
          <Input {...register('name')} placeholder="Website Redesign & CRM Setup" />
        </Field>

        <Field label="Client" required error={errors.clientId?.message}>
          <Controller
            name="clientId"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                options={clientOptions}
                value={field.value}
                onChange={field.onChange}
                placeholder="Search and select client..."
              />
            )}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Project Status" error={errors.status?.message}>
            <Select {...register('status')}>
              <option value="">Select status...</option>
              {statusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Priority" error={errors.priority?.message}>
            <Select {...register('priority')}>
              <option value="">Select priority...</option>
              {priorityOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Start Date" error={errors.startDate?.message}>
            <Input {...register('startDate')} type="date" />
          </Field>

          <Field label="Expected Deadline" error={errors.endDate?.message}>
            <Input {...register('endDate')} type="date" />
          </Field>
        </div>

        <Field label="Assigned Staff" error={errors.assignedStaff?.message}>
          <Select {...register('assignedStaff')}>
            <option value="">Select staff member...</option>
            {(users || []).map((u) => (
              <option key={u.id} value={u.name}>
                {u.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Project Description" error={errors.description?.message}>
          <Textarea {...register('description')} rows={3} placeholder="Scope, deliverables, and key milestones..." />
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : initial ? 'Save Changes' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
