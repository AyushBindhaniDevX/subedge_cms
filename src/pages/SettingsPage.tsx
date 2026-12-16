import { CheckCircle2, AlertCircle, KeyRound, Shield } from 'lucide-react';
import { Card } from '../components/ui/primitives';
import { useAuth } from '../context/AuthContext';
import { useSchemas } from '../hooks/useOpsData';

export function SettingsPage() {
  const { data: schemas, isLoading } = useSchemas();
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-[#222222]">System Settings & Access</h1>
        <p className="mt-1 text-[14px] text-[#6a6a6a]">
          Role-based security boundaries, client portal access instructions, and connected data modules.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#ff385c]" />
            <h2 className="text-[16px] font-semibold text-[#222222]">Active Session & Security Boundary</h2>
          </div>
          <p className="mt-2 text-[13px] text-[#6a6a6a] leading-relaxed">
            Signed in as <strong className="text-[#222222]">{user?.name}</strong> ({user?.email}) with role{' '}
            <span className="rounded-full bg-[#f7f7f7] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#222222]">
              {user?.role}
            </span>
            . All API routes enforce signed Bearer token verification and isolate client sessions server-side.
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#ff385c]" />
            <h2 className="text-[16px] font-semibold text-[#222222]">How Clients Log In to Their Portal</h2>
          </div>
          <ul className="mt-2 space-y-1.5 text-[13px] text-[#3f3f3f] list-disc pl-4">
            <li>
              <strong>Email + Portal Passcode:</strong> Clients select <em>Client Portal</em> on the login screen and
              enter their registered client email and portal passcode.
            </li>
            <li>
              <strong>Direct Invite Link:</strong> Staff can click <em>Copy Portal Link</em> on any client row in the{' '}
              <strong>Clients</strong> page to generate a 30-day signed access link.
            </li>
          </ul>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-[16px] font-semibold text-[#222222]">Connected SubEdge Data Modules</h2>
        {isLoading || !schemas ? (
          <Card className="p-6 text-[14px] text-[#6a6a6a]">Inspecting connected modules...</Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {Object.values(schemas).map((schema) => (
              <Card key={schema.key} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[15px] font-semibold text-[#222222]">{schema.title}</div>
                    <div className="text-[12px] text-[#6a6a6a]">
                      {Object.keys(schema.properties).length} mapped fields
                    </div>
                  </div>
                  {schema.accessible ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f7f7] px-2.5 py-0.5 text-[11px] font-semibold text-[#222222]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Connected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8f6] px-2.5 py-0.5 text-[11px] font-semibold text-[#c13515]">
                      <AlertCircle className="h-3.5 w-3.5" /> Restricted
                    </span>
                  )}
                </div>

                {schema.error && <p className="mt-2 text-[12px] text-[#c13515]">{schema.error}</p>}

                <div className="mt-3 max-h-48 overflow-y-auto rounded-[8px] border border-[#ebebeb] bg-[#f7f7f7] p-2.5 text-[12px]">
                  {Object.values(schema.properties).map((prop) => (
                    <div key={prop.name} className="flex items-center justify-between py-1">
                      <span className="font-medium text-[#222222]">{prop.name}</span>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-[#6a6a6a] border border-[#dddddd]">
                        {prop.type}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
