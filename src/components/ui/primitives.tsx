import React, { useMemo, useState } from 'react';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export function Card({
  className,
  children,
  elevated = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { elevated?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-[14px] border border-[#e2e8f0] bg-white',
        elevated && 'shadow-subedge',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  pill = false,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  pill?: boolean;
}) {
  const variants = {
    primary:
      'bg-[#0d7377] text-white hover:bg-[#0a5f62] active:bg-[#0a5f62] border border-[#0d7377] hover:border-[#0a5f62] disabled:bg-[#99d5d7] disabled:border-[#99d5d7]',
    secondary:
      'bg-white text-[#1a1a2e] border border-[#e2e8f0] hover:border-[#0d7377] hover:bg-[#f0f7f7] disabled:opacity-50',
    ghost: 'bg-transparent text-[#1a1a2e] hover:bg-[#f0f7f7] border border-transparent disabled:opacity-50',
    danger: 'bg-[#c13515] text-white hover:bg-[#b32505] border border-[#c13515] disabled:opacity-50',
  };
  const sizes = {
    sm: 'h-9 px-3.5 text-[13px] font-medium',
    md: 'h-10 px-5 text-[14px] font-medium',
    lg: 'h-12 px-6 text-[15px] font-semibold',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap',
        pill ? 'rounded-full' : 'rounded-[8px]',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 text-[14px] text-[#1a1a2e] placeholder:text-[#94a3b8] focus:border-2 focus:border-[#0d7377] focus:outline-none disabled:bg-[#f8fafc]',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2.5 text-[14px] text-[#1a1a2e] placeholder:text-[#94a3b8] focus:border-2 focus:border-[#0d7377] focus:outline-none disabled:bg-[#f8fafc]',
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-11 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 text-[14px] text-[#1a1a2e] focus:border-2 focus:border-[#0d7377] focus:outline-none disabled:bg-[#f8fafc]',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  disabled = false,
  allowClear = true,
}: {
  options: SearchableOption[];
  value?: string | null;
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(() => options.find((o) => o.value === value), [options, value]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || (o.sublabel && o.sublabel.toLowerCase().includes(q)),
    );
  }, [options, query]);

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex h-11 w-full items-center justify-between rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 text-left text-[14px] transition-colors hover:border-[#0d7377] focus:border-2 focus:border-[#0d7377] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f8fafc]',
          !selected && 'text-[#94a3b8]',
        )}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <div className="flex items-center gap-1">
          {allowClear && selected && !disabled && (
            <span
              role="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="rounded-full p-0.5 text-[#64748b] hover:bg-[#f0f7f7] hover:text-[#1a1a2e]"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronsUpDown className="h-3.5 w-3.5 text-[#64748b]" />
        </div>
      </button>

      {open && (
        <div className="shadow-subedge absolute z-50 mt-1.5 w-full rounded-[14px] border border-[#e2e8f0] bg-white">
          <div className="flex items-center border-b border-[#f1f5f9] px-3 py-2">
            <Search className="mr-2 h-3.5 w-3.5 text-[#64748b]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              autoFocus
              className="w-full text-[13px] text-[#1a1a2e] placeholder:text-[#94a3b8] focus:outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <div className="px-2.5 py-3 text-center text-xs text-[#64748b]">No matching options</div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13px] hover:bg-[#f0f7f7]',
                    opt.value === value && 'bg-[#f0f7f7] font-semibold text-[#0d7377]',
                  )}
                >
                  <div className="truncate">
                    <div>{opt.label}</div>
                    {opt.sublabel && <div className="text-[11px] text-[#64748b]">{opt.sublabel}</div>}
                  </div>
                  {opt.value === value && <Check className="h-3.5 w-3.5 shrink-0 text-[#0d7377]" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  Completed: 'bg-[#f0f7f7] text-[#0d7377] border-[#99d5d7]',
  Paid: 'bg-[#f0f7f7] text-[#0d7377] border-[#99d5d7]',
  Resolved: 'bg-[#f0f7f7] text-[#0d7377] border-[#99d5d7]',
  'In progress': 'bg-[#f0f7f7] text-[#0a5f62] border-[#2dd4bf]',
  'In Progress': 'bg-[#f0f7f7] text-[#0a5f62] border-[#2dd4bf]',
  Planning: 'bg-[#f8fafc] text-[#1a1a2e] border-[#e2e8f0]',
  Negotiation: 'bg-[#f8fafc] text-[#1a1a2e] border-[#e2e8f0]',
  'Proposal Sent': 'bg-[#f8fafc] text-[#1a1a2e] border-[#e2e8f0]',
  Pending: 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]',
  'Partially Paid': 'bg-[#f8fafc] text-[#1a1a2e] border-[#e2e8f0]',
  'Waiting on Client': 'bg-amber-50 text-amber-800 border-amber-200',
  Open: 'bg-[#f0f7f7] text-[#0d7377] border-[#99d5d7]',
  'To-Do': 'bg-[#f8fafc] text-[#3f3f3f] border-[#e2e8f0]',
  Inbox: 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]',
  Lead: 'bg-[#f8fafc] text-[#3f3f3f] border-[#e2e8f0]',
  Overdue: 'bg-rose-50 text-[#c13515] border-rose-200',
  Urgent: 'bg-rose-50 text-[#c13515] border-rose-200',
  Critical: 'bg-rose-50 text-[#c13515] border-rose-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  'High Priority': 'bg-amber-50 text-amber-800 border-amber-200',
  Medium: 'bg-[#f8fafc] text-[#1a1a2e] border-[#e2e8f0]',
  'Medium Priority': 'bg-[#f8fafc] text-[#1a1a2e] border-[#e2e8f0]',
  Low: 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]',
  'Low Priority': 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]',
  Closed: 'bg-[#f1f5f9] text-[#64748b] border-[#e2e8f0]',
  Waived: 'bg-[#f1f5f9] text-[#64748b] border-[#e2e8f0]',
};

export function StatusBadge({ value }: { value?: string | null }) {
  if (!value) return <span className="text-xs text-[#94a3b8]">—</span>;
  const cls = STATUS_COLORS[value] || 'bg-[#f8fafc] text-[#1a1a2e] border-[#e2e8f0]';
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', cls)}>
      {value}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a2e]/50 p-4">
      <div className={cn('shadow-subedge w-full rounded-[14px] border border-[#e2e8f0] bg-white', maxWidth)}>
        <div className="flex items-start justify-between border-b border-[#f1f5f9] px-6 py-4">
          <div>
            <h3 className="text-[18px] font-semibold text-[#1a1a2e]">{title}</h3>
            {description && <p className="mt-0.5 text-[13px] text-[#64748b]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f0f7f7] text-[#0d7377] hover:bg-[#e2e8f0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-[14px] text-[#3f3f3f]">{message}</p>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={loading}>
          {loading ? 'Processing...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium text-[#1a1a2e]">
        {label}
        {required && <span className="ml-0.5 text-[#c13515]">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[12px] font-medium text-[#c13515]">{error}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#e2e8f0] bg-white px-6 py-14 text-center">
      <p className="text-[16px] font-semibold text-[#1a1a2e]">{title}</p>
      <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
