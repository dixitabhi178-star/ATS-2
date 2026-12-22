import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Layers,
  Lock,
  Users,
} from 'lucide-react';
import {ALL_ROLES, RECRUITMENT_ROLES, SALES_ROLES} from '../../data/roles';
import {useAts} from '../../context/AtsContext';
import {Avatar} from '../shared/UIPrimitives';

export function LoginRoleSelector() {
  const {loginAsRole, loginWithCredentials} = useAts();
  const [team, setTeam] = useState<'All' | 'Recruitment' | 'Sales'>('All');
  const [selectedEmail, setSelectedEmail] = useState(ALL_ROLES[0].email);
  const [password, setPassword] = useState('demo-access');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [loginError, setLoginError] = useState('');

  const filteredRoles = useMemo(() => {
    if (team === 'Sales') return SALES_ROLES;
    if (team === 'Recruitment') return RECRUITMENT_ROLES;
    return ALL_ROLES;
  }, [team]);

  const selectedRole =
    ALL_ROLES.find((r) => r.email.toLowerCase() === selectedEmail.trim().toLowerCase()) ||
    filteredRoles[0] ||
    ALL_ROLES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const result = loginWithCredentials(
      selectedEmail,
      password,
      mfaRequired ? mfaCode : undefined
    );
    if (result.requireMfa) {
      setMfaRequired(true);
      setLoginError(result.error || '');
      return;
    }
    if (!result.ok) {
      setLoginError(result.error || 'Invalid credentials.');
    } else {
      setMfaRequired(false);
      setMfaCode('');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
      {/* Clean top bar */}
      <header className="bg-[#0F172A] border-b border-slate-800 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-display font-bold text-sm flex items-center justify-center">
            S
          </div>
          <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap font-display">
            SAGES ATS
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <span className="whitespace-nowrap">Role Access</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="whitespace-nowrap">{ALL_ROLES.length} Workspaces</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="whitespace-nowrap">Recruitment &amp; Sales Sync</span>
        </nav>

        <button
          type="button"
          onClick={() => loginAsRole(selectedRole.id)}
          className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          Open Workspace
        </button>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 lg:px-10 py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Sign-in Panel */}
          <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6 lg:sticky lg:top-6">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Demo Access · {ALL_ROLES.length} Roles
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
                Sign in to your workspace
              </h1>
              <p className="text-sm text-slate-600 mt-2">
                Choose a demo role account to open its dedicated dashboard and live pipeline.
              </p>
            </div>

            {/* Selected role summary card */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-3">
                <Avatar
                  initials={selectedRole.initials}
                  src={selectedRole.avatarUrl}
                  alt={selectedRole.name}
                  size="lg"
                  tone={selectedRole.department === 'Sales' ? 'emerald' : 'indigo'}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {selectedRole.role}
                  </div>
                  <div className="text-xs text-slate-600 truncate">{selectedRole.team}</div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {selectedRole.department} · {selectedRole.tier}
                  </div>
                </div>
              </div>
              <div className="pt-2.5 border-t border-slate-200 text-xs text-slate-600">
                {selectedRole.dashboardSubtitle}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Account Email
                </label>
                <input
                  type="email"
                  value={selectedEmail}
                  onChange={(e) => {
                    setSelectedEmail(e.target.value);
                    setMfaRequired(false);
                    setMfaCode('');
                    setLoginError('');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setLoginError('');
                    }}
                    placeholder="Enter password (demo-access)"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              {mfaRequired && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-blue-900">
                      Multi-Factor Authentication (MFA)
                    </label>
                    <span className="text-[10px] font-mono text-blue-700">Demo: 123456</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={mfaCode}
                    onChange={(e) => {
                      setMfaCode(e.target.value.replace(/\D/g, ''));
                      setLoginError('');
                    }}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3 py-2 text-sm border border-blue-300 rounded-lg bg-white font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              )}

              {loginError && (
                <p className="text-xs font-medium text-rose-600">{loginError}</p>
              )}

              <button
                type="submit"
                className={`w-full py-2.5 px-4 text-sm font-semibold text-white rounded-lg transition-colors flex items-center justify-center gap-2 ${
                  selectedRole.department === 'Sales'
                    ? 'bg-teal-600 hover:bg-teal-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                <span>{mfaRequired ? 'Verify MFA & Sign In' : `Login as ${selectedRole.role}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>Quick Switch</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => loginAsRole('recruiter')}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Recruiter
                </button>
                <button
                  type="button"
                  onClick={() => loginAsRole('sales')}
                  className="font-semibold text-teal-600 hover:underline"
                >
                  Sales
                </button>
              </div>
            </div>
          </section>

          {/* Right: 7 Demo Login Roles */}
          <section className="lg:col-span-8 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Demo Login Roles</h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Select any role below to sign in instantly
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                {(
                  [
                    {id: 'All', label: `All (${ALL_ROLES.length})`, icon: Layers},
                    {id: 'Recruitment', label: `Recruitment (${RECRUITMENT_ROLES.length})`, icon: Users},
                    {id: 'Sales', label: `Sales (${SALES_ROLES.length})`, icon: Building2},
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = team === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setTeam(tab.id);
                        const first =
                          tab.id === 'Sales'
                            ? SALES_ROLES[0]
                            : tab.id === 'Recruitment'
                            ? RECRUITMENT_ROLES[0]
                            : ALL_ROLES[0];
                        setSelectedEmail(first.email);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredRoles.map((r) => {
                const isSelected = r.id === selectedRole.id;
                const isSales = r.department === 'Sales';
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedEmail(r.email)}
                    onDoubleClick={() => loginAsRole(r.id)}
                    className={`text-left bg-white border rounded-xl p-5 transition-colors flex flex-col gap-3.5 ${
                      isSelected
                        ? isSales
                          ? 'border-teal-600 ring-2 ring-teal-500/15'
                          : 'border-blue-600 ring-2 ring-blue-500/15'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          initials={r.initials}
                          src={r.avatarUrl}
                          alt={r.name}
                          size="md"
                          tone={isSales ? 'emerald' : 'indigo'}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {r.role}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {r.department}
                          </div>
                        </div>
                      </div>
                      <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs font-mono text-slate-600 truncate">{r.email}</div>
                      <div className="text-[11px] text-slate-500 truncate">{r.team}</div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 truncate">{r.tier}</span>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          loginAsRole(r.id);
                        }}
                        className={`font-semibold whitespace-nowrap ${
                          isSales ? 'text-teal-700 hover:underline' : 'text-blue-700 hover:underline'
                        }`}
                      >
                        Login →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
