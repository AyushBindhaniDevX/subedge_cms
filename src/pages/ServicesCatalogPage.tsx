import { useState } from 'react';
import { ArrowRight, CheckCircle2, Globe, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Button, Card, Field, Input, Modal, Textarea } from '../components/ui/primitives';
import { useAuth } from '../context/AuthContext';
import { SUBEDGE_CONTACT, SUBEDGE_PROCESS, SUBEDGE_SERVICES, type SubedgeServiceItem } from '../data/subedgeServices';
import { useCreateOperation } from '../hooks/useOpsData';
import { ProjectFormModal } from '../components/forms/ProjectFormModal';

export function ServicesCatalogPage() {
  const { isClient } = useAuth();
  const createOp = useCreateOperation();

  const [requestService, setRequestService] = useState<SubedgeServiceItem | null>(null);
  const [notes, setNotes] = useState('');
  const [projectModalOpen, setProjectModalOpen] = useState(false);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestService) return;
    await createOp.mutateAsync({
      title: `Service Inquiry: ${requestService.name}`,
      updateType: 'Issue / Support Ticket',
      priority: 'Medium',
      currentStatus: 'Open',
      details: notes.trim() || `Requested information / engagement for ${requestService.name} (${requestService.badge}).`,
    });
    setNotes('');
    setRequestService(null);
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner matching subedge.com */}
      <div className="rounded-[14px] border border-[#e2e8f0] bg-gradient-to-br from-[#f0f7f7] via-white to-[#f8fafc] p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0d7377]/10 px-3 py-1 text-[11px] font-semibold text-[#0d7377]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Subedge Technologies — Core Capabilities & Products
            </span>
            <h1 className="text-[26px] font-bold tracking-tight text-[#1a1a2e] sm:text-[28px]">
              From Healthcare to Digital Excellence
            </h1>
            <p className="text-[14px] text-[#64748b] leading-relaxed">
              Your trusted partner for Healthcare Consulting, Talent Solutions, Cybersecurity & Governance, Digital
              Marketing, and Software Engineering.
            </p>
          </div>
          <a
            href={SUBEDGE_CONTACT.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 self-start rounded-[8px] border border-[#e2e8f0] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0d7377] hover:border-[#0d7377] hover:bg-[#f0f7f7]"
          >
            <Globe className="h-4 w-4" />
            Visit subedge.com
          </a>
        </div>
      </div>

      {/* Services & Product Grid */}
      <div>
        <h2 className="text-[18px] font-semibold text-[#1a1a2e] mb-4">Services & Product Suites</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SUBEDGE_SERVICES.map((svc) => (
            <Card key={svc.id} className="flex flex-col justify-between p-6 hover:border-[#0d7377] transition-colors">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    {svc.category}
                  </span>
                  <span className="rounded-full bg-[#f0f7f7] px-2.5 py-0.5 text-[11px] font-semibold text-[#0d7377]">
                    {svc.badge}
                  </span>
                </div>
                <div>
                  <h3 className="text-[17px] font-semibold text-[#1a1a2e]">{svc.name}</h3>
                  <p className="mt-0.5 text-[12px] font-medium text-[#0d7377]">{svc.tagline}</p>
                </div>
                <p className="text-[13px] text-[#3f3f3f] leading-relaxed">{svc.description}</p>
                <ul className="space-y-1.5 pt-1">
                  {svc.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-[12px] text-[#64748b]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0d7377]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-[#f1f5f9]">
                {isClient ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-between"
                    onClick={() => setRequestService(svc)}
                  >
                    <span>Request This Service</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#0d7377]" />
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-between"
                    onClick={() => setProjectModalOpen(true)}
                  >
                    <span>Launch Client Project</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#0d7377]" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* 6-Step Delivery Process */}
      <Card className="p-6">
        <h2 className="text-[18px] font-semibold text-[#1a1a2e]">Subedge Delivery Process</h2>
        <p className="mt-0.5 text-[13px] text-[#64748b]">
          A proven 6-step framework for predictable enterprise outcomes.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {SUBEDGE_PROCESS.map((p) => (
            <div key={p.step} className="rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-4">
              <div className="text-[12px] font-bold text-[#0d7377]">STEP {p.step}</div>
              <div className="mt-1 text-[14px] font-semibold text-[#1a1a2e]">{p.title}</div>
              <p className="mt-1 text-[12px] text-[#64748b] leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Offices & Contact */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1a1a2e]">
            <MapPin className="h-4 w-4 text-[#0d7377]" /> Corporate Office
          </div>
          <p className="text-[12px] text-[#64748b] leading-relaxed">{SUBEDGE_CONTACT.corporateOffice}</p>
        </Card>
        <Card className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1a1a2e]">
            <MapPin className="h-4 w-4 text-[#0d7377]" /> Development Office
          </div>
          <p className="text-[12px] text-[#64748b] leading-relaxed">{SUBEDGE_CONTACT.developmentOffice}</p>
        </Card>
        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1a1a2e]">
            <Phone className="h-4 w-4 text-[#0d7377]" /> {SUBEDGE_CONTACT.phone}
          </div>
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1a1a2e]">
            <Mail className="h-4 w-4 text-[#0d7377]" /> {SUBEDGE_CONTACT.email}
          </div>
        </Card>
      </div>

      {/* Client Service Request Modal */}
      <Modal
        open={Boolean(requestService)}
        onClose={() => setRequestService(null)}
        title={`Request: ${requestService?.name || ''}`}
        description="Submit a service inquiry directly to your Subedge account team."
      >
        <form onSubmit={handleRequestSubmit} className="space-y-4">
          <Field label="Selected Service">
            <Input value={requestService?.name || ''} disabled />
          </Field>
          <Field label="Project Goals / Requirements" required>
            <Textarea
              required
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tell us about your timeline, scope, or compliance requirements..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRequestService(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createOp.isPending}>
              {createOp.isPending ? 'Submitting...' : 'Send Request'}
            </Button>
          </div>
        </form>
      </Modal>

      <ProjectFormModal open={projectModalOpen} onClose={() => setProjectModalOpen(false)} />
    </div>
  );
}
