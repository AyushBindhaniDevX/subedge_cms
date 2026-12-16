import { useState } from 'react';
import { Building2, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, Field, Input, Select } from '../components/ui/primitives';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';

type LoginTab = 'company' | 'client';

export function LoginPage() {
  const { loginStaff, loginClient, loginWithPortalToken } = useAuth();
  const [tab, setTab] = useState<LoginTab>('company');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Company login state
  const [staffEmail, setStaffEmail] = useState('ops@subedge.com');
  const [staffRole, setStaffRole] = useState<'admin' | 'hr_ops' | 'staff'>('admin');
  const [staffPasscode, setStaffPasscode] = useState('');

  // Client login state
  const [clientMode, setClientMode] = useState<'credentials' | 'token'>('credentials');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPasscode, setClientPasscode] = useState('');
  const [portalToken, setPortalToken] = useState('');

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await loginStaff({ email: staffEmail, passcode: staffPasscode, role: staffRole });
      toast.success('Signed in to SubEdge CMS');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (clientMode === 'token') {
        const cleanToken = portalToken.includes('portalToken=')
          ? new URL(portalToken).searchParams.get('portalToken') || portalToken
          : portalToken.trim();
        await loginWithPortalToken(cleanToken);
      } else {
        await loginClient({ email: clientEmail, passcode: clientPasscode });
      }
      toast.success('Welcome to your Subedge Client Portal');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#1a1a2e] flex flex-col">
      <header className="h-20 border-b border-[#e2e8f0] px-6 sm:px-10 flex items-center justify-between bg-white">
        <div className="flex items-center gap-3">
          <img src="/subedge-logo.png" alt="Subedge" className="h-8 w-auto object-contain" />
          <div className="border-l border-[#e2e8f0] pl-3">
            <div className="text-[15px] font-semibold tracking-tight text-[#1a1a2e]">SubEdge CMS</div>
            <div className="text-[11px] text-[#64748b]">Client Management System</div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-[13px] text-[#64748b]">
          <ShieldCheck className="h-4 w-4 text-[#0d7377]" />
          <span>HIPAA & SOC 2 Aligned Workspace</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[#f0f7f7]/60 to-[#f8fafc]">
        <div className="w-full max-w-[460px] space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-[28px] font-bold tracking-tight text-[#1a1a2e] leading-[1.3]">
              SubEdge Client Management
            </h1>
            <p className="text-[14px] text-[#64748b]">
              Sign in to manage enterprise operations or access your dedicated client portal.
            </p>
          </div>

          <Card elevated className="p-6 sm:p-7">
            <div className="grid grid-cols-2 rounded-full border border-[#e2e8f0] bg-[#f8fafc] p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setTab('company');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-[13px] font-semibold transition-all cursor-pointer ${
                  tab === 'company' ? 'bg-[#0d7377] text-white shadow-sm' : 'text-[#64748b] hover:text-[#1a1a2e]'
                }`}
              >
                <Building2 className="h-4 w-4" />
                Company Staff
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('client');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-[13px] font-semibold transition-all cursor-pointer ${
                  tab === 'client' ? 'bg-[#0d7377] text-white shadow-sm' : 'text-[#64748b] hover:text-[#1a1a2e]'
                }`}
              >
                <UserCheck className="h-4 w-4" />
                Client Portal
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-[8px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-[#c13515]">
                {error}
              </div>
            )}

            {tab === 'company' ? (
              <form onSubmit={handleStaffSubmit} className="space-y-4">
                <Field label="Work Email" required>
                  <Input
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="you@subedge.com"
                    className="h-12"
                  />
                </Field>

                <Field label="Access Role" required>
                  <Select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as 'admin' | 'hr_ops' | 'staff')}
                    className="h-12"
                  >
                    <option value="admin">Admin (Full Operations)</option>
                    <option value="hr_ops">HR / Operations</option>
                    <option value="staff">Staff Member</option>
                  </Select>
                </Field>

                <Field label="Company Passcode" required>
                  <Input
                    type="password"
                    required
                    value={staffPasscode}
                    onChange={(e) => setStaffPasscode(e.target.value)}
                    placeholder="Enter company access passcode"
                    className="h-12"
                  />
                </Field>

                <Button type="submit" size="lg" className="w-full mt-2" disabled={submitting}>
                  {submitting ? 'Signing in...' : 'Sign in to Company Workspace'}
                </Button>

                <p className="text-center text-[12px] text-[#64748b] pt-1">
                  Default dev passcode: <span className="font-mono text-[#1a1a2e]">subedge-staff-2026</span>
                </p>
              </form>
            ) : (
              <form onSubmit={handleClientSubmit} className="space-y-4">
                <div className="flex items-center justify-between text-[12px] border-b border-[#f1f5f9] pb-3">
                  <span className="font-medium text-[#64748b]">Sign-in method</span>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setClientMode('credentials')}
                      className={`font-semibold cursor-pointer ${
                        clientMode === 'credentials' ? 'text-[#0d7377] underline' : 'text-[#64748b]'
                      }`}
                    >
                      Email & Passcode
                    </button>
                    <button
                      type="button"
                      onClick={() => setClientMode('token')}
                      className={`font-semibold cursor-pointer ${
                        clientMode === 'token' ? 'text-[#0d7377] underline' : 'text-[#64748b]'
                      }`}
                    >
                      Invite Link / Token
                    </button>
                  </div>
                </div>

                {clientMode === 'credentials' ? (
                  <>
                    <Field label="Registered Client Email" required>
                      <Input
                        type="email"
                        required
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="contact@clientcompany.com"
                        className="h-12"
                      />
                    </Field>
                    <Field label="Portal Passcode" required>
                      <Input
                        type="password"
                        required
                        value={clientPasscode}
                        onChange={(e) => setClientPasscode(e.target.value)}
                        placeholder="Enter client portal passcode"
                        className="h-12"
                      />
                    </Field>
                  </>
                ) : (
                  <Field label="Client Portal Invite Link or Token" required>
                    <Input
                      type="text"
                      required
                      value={portalToken}
                      onChange={(e) => setPortalToken(e.target.value)}
                      placeholder="Paste your invite URL or token..."
                      className="h-12"
                    />
                  </Field>
                )}

                <Button type="submit" size="lg" className="w-full mt-2" disabled={submitting}>
                  <KeyRound className="h-4 w-4" />
                  {submitting ? 'Verifying...' : 'Access Client Portal'}
                </Button>

                <div className="rounded-[8px] bg-[#f0f7f7] p-3 text-[12px] text-[#3f3f3f] leading-relaxed">
                  <strong className="text-[#0d7377]">How clients sign in:</strong> Use your registered email and portal
                  passcode (default dev: <span className="font-mono text-[#1a1a2e]">subedge-client-2026</span>), or open
                  the direct invite link shared by your Subedge account manager.
                </div>
              </form>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
