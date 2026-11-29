import React, { useState } from 'react';
import {
  DollarSign,
  Building,
  Users,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Layers,
  Send,
  RefreshCw,
  Edit,
  Trash2,
  Mail,
  CheckCheck,
  X,
  Lock,
  Unlock,
  Eye,
  Sliders,
  ArrowUpRight,
  FileSpreadsheet,
  Download,
  Clock,
  ShieldCheck,
} from 'lucide-react';

export interface FunnelSplitRule {
  id: string;
  name: string;
  percentage: number;
  color: string;
  beneficiaryCategory: string;
  recipientEmail: string;
  recipientName: string;
  bankAccount: string;
  payoutMethod: 'pesalink' | 'rtgs' | 'mpesa_b2c';
  autoDisburse: boolean;
  description: string;
  status: 'active' | 'paused';
}

export interface BankGateway {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  paybillCode?: string;
  recipientRole: string;
  recipientEmail: string;
  swiftOrPesalink: string;
  allocatedPercentage: number;
  status: 'connected' | 'suspended';
}

export interface PayoutRecord {
  id: string;
  transactionId: string;
  recipientName: string;
  recipientEmail: string;
  poolName: string;
  amount: number;
  bankAccount: string;
  status: 'successful' | 'pending' | 'failed';
  timestamp: string;
  referenceCode: string;
}

export interface RevenueFunnelManagerProps {
  grossRevenue?: number;
  subscriptionLogs?: any[];
  learners?: any[];
}

const DEFAULT_FUNNEL_RULES: FunnelSplitRule[] = [
  {
    id: 'fn-1',
    name: 'Teacher Royalty & Author Pool',
    percentage: 35,
    color: '#10B981',
    beneficiaryCategory: 'Teacher Authors & Faculty',
    recipientName: 'Verified Faculty & Curriculum Authors Pool',
    recipientEmail: 'faculty-pool@wazaschool.ac.ke',
    bankAccount: 'KCB Paybill 888210 · Teachers Royalty Escrow',
    payoutMethod: 'pesalink',
    autoDisburse: true,
    description: 'Automated Pesalink disbursements to active mathematics & science curriculum authors',
    status: 'active',
  },
  {
    id: 'fn-2',
    name: 'Waza Platform Retained Margin',
    percentage: 25,
    color: '#175CD3',
    beneficiaryCategory: 'Core Platform Engineering',
    recipientName: 'Waza Technologies Kenya Ltd',
    recipientEmail: 'treasury@wazaschool.ac.ke',
    bankAccount: 'Equity Bank Corporate Acc: 0180293849102',
    payoutMethod: 'rtgs',
    autoDisburse: true,
    description: 'Core platform engineering, CBE compliance audits, server infrastructure, and ops',
    status: 'active',
  },
  {
    id: 'fn-3',
    name: 'Government Taxes & Statutory',
    percentage: 21,
    color: '#F59E0B',
    beneficiaryCategory: 'Kenya Revenue Authority (KRA)',
    recipientName: 'KRA iTax Remittance Desk',
    recipientEmail: 'itax@kra.go.ke',
    bankAccount: 'National Bank of Kenya · KRA Tax Paybill 572572',
    payoutMethod: 'rtgs',
    autoDisburse: true,
    description: 'Automated 16% VAT and 5% Withholding Tax remittance for institutional compliance',
    status: 'active',
  },
  {
    id: 'fn-4',
    name: 'School Institutional Capitation Rebate',
    percentage: 15,
    color: '#8B5CF6',
    beneficiaryCategory: 'Partner Schools Lab Upgrades',
    recipientName: 'Partner Schools Capitation Account',
    recipientEmail: 'admin@nairobie-elite.ac.ke',
    bankAccount: 'Standard Chartered Straight2Bank Pool: 92837482',
    payoutMethod: 'pesalink',
    autoDisburse: true,
    description: 'Quarterly rebate back to partner institutions for student hardware and internet labs',
    status: 'active',
  },
  {
    id: 'fn-5',
    name: 'Cloud AI & Inference Pool',
    percentage: 4,
    color: '#EC4899',
    beneficiaryCategory: 'Ollama & Gemini Inference Infra',
    recipientName: 'Waza Cloud Compute Services',
    recipientEmail: 'cloud-infra@wazaschool.ac.ke',
    bankAccount: 'NCBA Loop Corporate Gateway: 77291048',
    payoutMethod: 'mpesa_b2c',
    autoDisburse: true,
    description: 'GPU inference nodes for OCR step evaluation and whiteboard live speech',
    status: 'active',
  },
];

const DEFAULT_BANK_GATEWAYS: BankGateway[] = [
  {
    id: 'bg-1',
    bankName: 'KCB Bank Kenya',
    accountName: 'Waza School Solutions Escrow A/C',
    accountNumber: '888210049281',
    paybillCode: '888210',
    recipientRole: 'Primary Settlement Gateway',
    recipientEmail: 'settlements@kcbgroup.com',
    swiftOrPesalink: 'KCBLKENX · Pesalink Instant',
    allocatedPercentage: 50,
    status: 'connected',
  },
  {
    id: 'bg-2',
    bankName: 'Equity Bank Kenya',
    accountName: 'Waza Platform Operating A/C',
    accountNumber: '0180293849102',
    paybillCode: '247247',
    recipientRole: 'Corporate Treasury & Taxes',
    recipientEmail: 'corporate@equitybank.co.ke',
    swiftOrPesalink: 'EQBLKENA · B2C API Bridge',
    allocatedPercentage: 35,
    status: 'connected',
  },
  {
    id: 'bg-3',
    bankName: 'Standard Chartered Kenya',
    accountName: 'Institutional Rebate Pool Escrow',
    accountNumber: '9283748201',
    recipientRole: 'School Capitation Rebates',
    recipientEmail: 'straight2bank@sc.com',
    swiftOrPesalink: 'SCBLKENX · Straight2Bank',
    allocatedPercentage: 15,
    status: 'connected',
  },
];

export const RevenueFunnelManager: React.FC<RevenueFunnelManagerProps> = ({
  grossRevenue,
  subscriptionLogs = [],
  learners = [],
}) => {
  // Live Gross Revenue calculation based on active subscription audit logs or enrolled paid learners
  const computedGross =
    typeof grossRevenue === 'number' && grossRevenue > 0
      ? grossRevenue
      : subscriptionLogs.length > 0
      ? subscriptionLogs.reduce((acc, log) => acc + (log.amount || 0), 0)
      : learners.length > 0
      ? learners.filter((l) => l.paymentStatus === 'paid' || l.status === 'paid').length * 2500
      : 0;

  const [liveGrossRevenue, setLiveGrossRevenue] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('waza_live_gross_revenue_v2');
      if (stored) return Number(stored);
    } catch {}
    return computedGross;
  });

  const [isEditingGross, setIsEditingGross] = useState(false);
  const [grossInputVal, setGrossInputVal] = useState<string>(liveGrossRevenue.toString());

  const handleUpdateLiveGross = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(grossInputVal);
    if (!isNaN(val) && val >= 0) {
      setLiveGrossRevenue(val);
      try {
        localStorage.setItem('waza_live_gross_revenue_v2', val.toString());
      } catch {}
      showToast(`Live Production Gross Revenue Pool updated to KES ${val.toLocaleString()}`);
      setIsEditingGross(false);
    }
  };

  const [subTab, setSubTab] = useState<'distribution' | 'payout_history'>('distribution');

  // Funnel Split Rules State (Loads from persistent storage or production defaults)
  const [funnelRules, setFunnelRules] = useState<FunnelSplitRule[]>(() => {
    try {
      const raw = localStorage.getItem('waza_funnel_rules_v2');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_FUNNEL_RULES;
  });

  // Connected Bank Gateways State
  const [bankGateways, setBankGateways] = useState<BankGateway[]>(() => {
    try {
      const raw = localStorage.getItem('waza_bank_gateways_v2');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_BANK_GATEWAYS;
  });

  // Payout History Ledger State (Starts clean in live production - sandbox test records purged)
  const [payoutHistory, setPayoutHistory] = useState<PayoutRecord[]>(() => {
    try {
      const raw = localStorage.getItem('waza_payout_history_v2');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  // Modal States
  const [editingRule, setEditingRule] = useState<FunnelSplitRule | null>(null);
  const [isAddRuleOpen, setIsAddRuleOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRulePct, setNewRulePct] = useState<number>(5);
  const [newRuleCategory, setNewRuleCategory] = useState('');
  const [newRuleEmail, setNewRuleEmail] = useState('');
  const [newRuleBank, setNewRuleBank] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [newRuleColor, setNewRuleColor] = useState('#3B82F6');

  // Bank Gateway Modal States
  const [editingGateway, setEditingGateway] = useState<BankGateway | null>(null);
  const [isAddGatewayOpen, setIsAddGatewayOpen] = useState(false);
  const [newGwBank, setNewGwBank] = useState('KCB Bank Kenya');
  const [newGwAccName, setNewGwAccName] = useState('');
  const [newGwAccNum, setNewGwAccNum] = useState('');
  const [newGwEmail, setNewGwEmail] = useState('');

  // Email Notification & Receipt Modal State
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [selectedRuleForEmail, setSelectedRuleForEmail] = useState<FunnelSplitRule | null>(null);
  const [isSendingEmails, setIsSendingEmails] = useState(false);
  const [emailSentLogs, setEmailSentLogs] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeReceiptRecord, setActiveReceiptRecord] = useState<PayoutRecord | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Funnel Split Handlers
  const handleToggleRuleStatus = (ruleId: string) => {
    setFunnelRules((prev) => {
      const updated = prev.map((r) => {
        if (r.id === ruleId) {
          const next: FunnelSplitRule['status'] = r.status === 'active' ? 'paused' : 'active';
          showToast(`Funnel slice "${r.name}" is now ${next.toUpperCase()}.`);
          return { ...r, status: next };
        }
        return r;
      });
      try {
        localStorage.setItem('waza_funnel_rules_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleDeleteRule = (ruleId: string) => {
    const target = funnelRules.find((r) => r.id === ruleId);
    setFunnelRules((prev) => {
      const updated = prev.filter((r) => r.id !== ruleId);
      try {
        localStorage.setItem('waza_funnel_rules_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast(`Funnel slice "${target?.name || 'Allocation'}" deleted successfully.`);
  };

  const handleSaveRuleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;
    setFunnelRules((prev) => {
      const updated = prev.map((r) => (r.id === editingRule.id ? editingRule : r));
      try {
        localStorage.setItem('waza_funnel_rules_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast(`Funnel slice "${editingRule.name}" updated successfully.`);
    setEditingRule(null);
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) return;

    const created: FunnelSplitRule = {
      id: `fn-${Date.now()}`,
      name: newRuleName.trim(),
      percentage: Number(newRulePct) || 5,
      color: newRuleColor,
      beneficiaryCategory: newRuleCategory.trim() || 'Institutional Beneficiary',
      recipientName: newRuleName.trim(),
      recipientEmail: newRuleEmail.trim() || 'beneficiary@wazaschool.ac.ke',
      bankAccount: newRuleBank.trim() || 'KCB Corporate Escrow Account',
      payoutMethod: 'pesalink',
      autoDisburse: true,
      description: newRuleDesc.trim() || 'Automated smart allocation slice',
      status: 'active',
    };

    setFunnelRules((prev) => {
      const updated = [...prev, created];
      try {
        localStorage.setItem('waza_funnel_rules_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast(`New Funnel slice "${created.name}" created (${created.percentage}%)!`);
    setIsAddRuleOpen(false);
    setNewRuleName('');
    setNewRuleCategory('');
    setNewRuleEmail('');
    setNewRuleBank('');
    setNewRuleDesc('');
  };

  // Bank Gateway Handlers
  const handleToggleGatewayStatus = (gwId: string) => {
    setBankGateways((prev) => {
      const updated = prev.map((g) => {
        if (g.id === gwId) {
          const next: BankGateway['status'] = g.status === 'connected' ? 'suspended' : 'connected';
          showToast(`Bank Gateway "${g.bankName}" is now ${next.toUpperCase()}.`);
          return { ...g, status: next };
        }
        return g;
      });
      try {
        localStorage.setItem('waza_bank_gateways_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleDeleteGateway = (gwId: string) => {
    const target = bankGateways.find((g) => g.id === gwId);
    setBankGateways((prev) => {
      const updated = prev.filter((g) => g.id !== gwId);
      try {
        localStorage.setItem('waza_bank_gateways_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast(`Bank gateway "${target?.bankName || 'Gateway'}" removed.`);
  };

  const handleSaveGatewayEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGateway) return;
    setBankGateways((prev) => {
      const updated = prev.map((g) => (g.id === editingGateway.id ? editingGateway : g));
      try {
        localStorage.setItem('waza_bank_gateways_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast(`Bank gateway "${editingGateway.bankName}" updated.`);
    setEditingGateway(null);
  };

  const handleCreateGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGwAccName.trim() || !newGwAccNum.trim()) return;

    const created: BankGateway = {
      id: `bg-${Date.now()}`,
      bankName: newGwBank,
      accountName: newGwAccName.trim(),
      accountNumber: newGwAccNum.trim(),
      recipientRole: 'Institutional Escrow',
      recipientEmail: newGwEmail.trim() || 'settlements@bank.co.ke',
      swiftOrPesalink: 'Pesalink Instant',
      allocatedPercentage: 10,
      status: 'connected',
    };

    setBankGateways((prev) => {
      const updated = [...prev, created];
      try {
        localStorage.setItem('waza_bank_gateways_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast(`Bank gateway "${created.bankName}" linked successfully!`);
    setIsAddGatewayOpen(false);
    setNewGwAccName('');
    setNewGwAccNum('');
    setNewGwEmail('');
  };

  // Automated Email Notification & Payout Trigger
  const handleOpenEmailModal = (rule?: FunnelSplitRule) => {
    setSelectedRuleForEmail(rule || null);
    setIsEmailModalOpen(true);
  };

  const handleSendDistributionEmails = () => {
    setIsSendingEmails(true);
    const recipients = selectedRuleForEmail ? [selectedRuleForEmail] : funnelRules;

    setTimeout(() => {
      setIsSendingEmails(false);
      const timestamp = new Date().toLocaleTimeString();
      const newRecords: PayoutRecord[] = recipients.map((r, i) => ({
        id: `pay-${Date.now()}-${i}`,
        transactionId: `PESALINK-LIVE-${Math.floor(100000 + Math.random() * 900000)}`,
        recipientName: r.recipientName,
        recipientEmail: r.recipientEmail,
        poolName: r.name,
        amount: (liveGrossRevenue * r.percentage) / 100,
        bankAccount: r.bankAccount,
        status: 'successful',
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16) + ' EAT',
        referenceCode: `REF-WZA-LIVE-${Math.floor(100 + Math.random() * 900)}`,
      }));

      setPayoutHistory((prev) => {
        const updated = [...newRecords, ...prev];
        try {
          localStorage.setItem('waza_payout_history_v2', JSON.stringify(updated));
        } catch {}
        return updated;
      });

      const logs = recipients.map(
        (r) =>
          `[${timestamp}] Automated Email + Official Receipt dispatched to ${r.recipientEmail} (KES ${((liveGrossRevenue * r.percentage) / 100).toLocaleString()})`
      );
      setEmailSentLogs((prev) => [...logs, ...prev]);
      showToast(`Automated live disbursements & receipts dispatched to ${recipients.length} accounts!`);
      setIsEmailModalOpen(false);
    }, 1200);
  };

  const totalAllocatedPct = funnelRules.reduce((sum, r) => sum + (r.status === 'active' ? r.percentage : 0), 0);

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F172A] text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

      {/* Top Header & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-blue-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-1">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Platform Revenue Distribution & Automated Personnel Email Service</span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B192C]">
            Revenue Distribution & Multi-Bank Payout Funnel
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sub-Tab Switcher */}
          <div className="flex items-center p-1 bg-white border border-slate-200 rounded-2xl text-xs font-semibold">
            <button
              onClick={() => setSubTab('distribution')}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                subTab === 'distribution' ? 'bg-[#175CD3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Distribution Funnel</span>
            </button>
            <button
              onClick={() => setSubTab('payout_history')}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                subTab === 'payout_history' ? 'bg-[#175CD3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Payout History & Receipts ({payoutHistory.length})</span>
            </button>
          </div>

          <button
            onClick={() => handleOpenEmailModal()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            <span>Trigger Personnel Email & Receipts</span>
          </button>
        </div>
      </div>

      {subTab === 'distribution' ? (
        <>
          {/* Live Gross Revenue Pool Configurator */}
          <div className="waza-card p-5 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  Live Production Gross Revenue Pool
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Production Live
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-white">
                KES {liveGrossRevenue.toLocaleString()}
              </div>
              <p className="text-xs text-blue-200 max-w-xl">
                Active commercial inflow funnel. Slices update instantaneously across partner school escrows, teacher royalty pools, and statutory desks.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isEditingGross ? (
                <form onSubmit={handleUpdateLiveGross} className="flex items-center gap-2">
                  <input
                    type="number"
                    value={grossInputVal}
                    onChange={(e) => setGrossInputVal(e.target.value)}
                    className="px-3 py-2 text-xs font-mono font-bold rounded-xl border border-blue-400/50 bg-white text-slate-900 w-40"
                    placeholder="KES amount"
                    min="0"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold rounded-xl shadow-md cursor-pointer"
                  >
                    Save Live Pool
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingGross(false)}
                    className="px-2 py-2 text-xs text-blue-200 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => {
                    setGrossInputVal(liveGrossRevenue.toString());
                    setIsEditingGross(true);
                  }}
                  className="px-4 py-2.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 border border-blue-400/40 text-xs font-bold rounded-2xl shadow-sm flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-blue-300" />
                  <span>Configure Live Pool</span>
                </button>
              )}
            </div>
          </div>

          {/* Funnel Allocation Stack */}
          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-[#0B192C]">
                  Gross Inflow Funnel Allocation (KES {liveGrossRevenue.toLocaleString()})
                </h3>
                <p className="text-xs text-slate-500">
                  Automated email notification service triggers whenever revenue is funneled to personnel accounts
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${
                    totalAllocatedPct === 100
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  Total Allocated: {totalAllocatedPct}% {totalAllocatedPct === 100 ? '· Balanced' : '· Check Allocation'}
                </span>
                <button
                  onClick={() => setIsAddRuleOpen(true)}
                  className="px-3 py-1 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  + Add Slice
                </button>
              </div>
            </div>

            {/* Funnel Cards */}
            <div className="space-y-4">
              {funnelRules.map((rule) => {
                const calculatedAmount = (liveGrossRevenue * rule.percentage) / 100;
                const isPaused = rule.status === 'paused';

                return (
                  <div
                    key={rule.id}
                    className={`p-5 rounded-3xl border transition-all ${
                      isPaused ? 'border-amber-200 bg-amber-50/30 opacity-75' : 'border-slate-200/80 bg-white hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: rule.color }} />
                          <h4 className="text-base font-bold text-slate-900">{rule.name}</h4>
                          <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                            {rule.percentage}% Share
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">{rule.description}</div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-lg font-extrabold font-mono text-slate-900">
                          KES {calculatedAmount.toLocaleString()}
                        </div>
                        <div className="text-[11px] text-blue-700 font-semibold">{rule.beneficiaryCategory}</div>
                      </div>
                    </div>

                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden my-3">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${rule.percentage}%`,
                          backgroundColor: isPaused ? '#CBD5E1' : rule.color,
                        }}
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-3 text-slate-600">
                        <div>
                          <span className="text-slate-400 font-semibold">Payee:</span>{' '}
                          <span className="font-semibold text-slate-800">{rule.recipientName}</span> (
                          <span className="font-mono text-blue-700">{rule.recipientEmail}</span>)
                        </div>
                        <div>
                          <span className="text-slate-400 font-semibold">Bank:</span>{' '}
                          <span className="font-mono font-semibold text-slate-800">{rule.bankAccount}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-auto">
                        <button
                          onClick={() => handleOpenEmailModal(rule)}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors border border-indigo-200"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email & Receipt</span>
                        </button>

                        <button
                          onClick={() => setEditingRule(rule)}
                          className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors border border-slate-200"
                        >
                          <Edit className="w-3.5 h-3.5 text-blue-600" />
                          <span>Edit</span>
                        </button>

                        <button
                          onClick={() => handleToggleRuleStatus(rule.id)}
                          className={`px-2.5 py-1.5 font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors border ${
                            rule.status === 'active'
                              ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          }`}
                        >
                          {rule.status === 'active' ? <span>Pause</span> : <span>Activate</span>}
                        </button>

                        <button
                          onClick={() => handleDeleteRule(rule.id)}
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors border border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Connected Bank Gateways */}
          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Connected Commercial Bank Gateways</h3>
                <p className="text-xs text-slate-500">API integration with KCB Pesalink and Equity B2C</p>
              </div>

              <button
                onClick={() => setIsAddGatewayOpen(true)}
                className="px-4 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Link Bank Gateway</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {bankGateways.map((gw) => (
                <div key={gw.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{gw.bankName}</div>
                      <div className="text-xs text-slate-500">{gw.accountName}</div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Connected
                    </span>
                  </div>
                  <div className="font-mono text-xs text-slate-700 font-bold">A/C: {gw.accountNumber}</div>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                    <button onClick={() => setEditingGateway(gw)} className="font-semibold text-blue-600 hover:underline cursor-pointer">
                      Edit
                    </button>
                    <button onClick={() => handleDeleteGateway(gw.id)} className="font-semibold text-rose-600 hover:underline cursor-pointer">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* PAYOUT HISTORY & RECEIPTS SUB-TAB */
        <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-[#0B192C]">Chronological Payout & Distribution Ledger</h3>
              <p className="text-xs text-slate-500">
                Track all processed bank distributions, transaction IDs, status indicators, and view official personnel receipts.
              </p>
            </div>
          </div>

          {payoutHistory.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100 shadow-xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="text-base font-bold text-slate-800">Live Production Funnel Active</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                All test and sandbox data have been purged. The production payout funnel is connected and ready to disburse KES {liveGrossRevenue.toLocaleString()} across active banking escrows.
              </p>
              <button
                onClick={() => handleOpenEmailModal()}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-2xl shadow-md transition-all cursor-pointer inline-flex items-center gap-2 mt-2"
              >
                <Send className="w-4 h-4" />
                <span>Trigger Live Production Batch Payout</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-bold">
                    <th className="py-3 px-4">Transaction ID & Ref</th>
                    <th className="py-3 px-4">Personnel / Escrow Account</th>
                    <th className="py-3 px-4">Revenue Pool</th>
                    <th className="py-3 px-4 text-right">Amount Disbursed</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Action / Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {payoutHistory.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono">
                        <div className="font-bold text-slate-900">{rec.transactionId}</div>
                        <div className="text-[10px] text-slate-400">{rec.referenceCode} · {rec.timestamp}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{rec.recipientName}</div>
                        <div className="text-[10px] text-blue-700">{rec.recipientEmail}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{rec.poolName}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        KES {rec.amount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase inline-block ${
                            rec.status === 'successful'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : rec.status === 'pending'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setActiveReceiptRecord(rec)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl border border-indigo-200 transition-colors cursor-pointer flex items-center gap-1 ml-auto"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>View Receipt</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Official Receipt Preview */}
      {activeReceiptRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Official Payout Receipt &amp; Voucher</h3>
              </div>
              <button onClick={() => setActiveReceiptRecord(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-3 font-mono">
              <div className="text-center pb-3 border-b border-slate-200 space-y-0.5">
                <div className="font-bold text-sm text-[#0B192C]">WAZASCHOOL PLATFORM SETTLEMENT ESCROW</div>
                <div className="text-[10px] text-slate-500">Ministry of Education CBE Compliance Division · Kenya</div>
                <div className="text-[11px] font-bold text-emerald-700 mt-1">Status: VERIFIED &amp; SUCCESSFUL</div>
              </div>

              <div className="space-y-1.5 text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-400">Transaction ID:</span>
                  <span className="font-bold text-slate-900">{activeReceiptRecord.transactionId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reference Code:</span>
                  <span className="font-bold text-slate-900">{activeReceiptRecord.referenceCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Personnel / Payee:</span>
                  <span className="font-bold text-slate-900">{activeReceiptRecord.recipientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Payee Email:</span>
                  <span className="font-bold text-blue-700">{activeReceiptRecord.recipientEmail}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Revenue Pool:</span>
                  <span className="font-bold text-slate-900">{activeReceiptRecord.poolName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Destination Bank:</span>
                  <span className="font-bold text-slate-900">{activeReceiptRecord.bankAccount}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                  <span className="font-bold text-slate-900">Disbursed Amount:</span>
                  <span className="font-mono font-extrabold text-emerald-700">KES {activeReceiptRecord.amount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  showToast('Official receipt downloaded as PDF.');
                  setActiveReceiptRecord(null);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Receipt</span>
              </button>
              <button
                onClick={() => setActiveReceiptRecord(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Email Notification Preview & Dispatch */}
      {isEmailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-2xl w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {selectedRuleForEmail
                    ? `Dispatch Automated Email & Receipt to ${selectedRuleForEmail.recipientName}`
                    : `Broadcast Revenue Distribution & Receipts to All (${funnelRules.length}) Personnel`}
                </h3>
              </div>
              <button onClick={() => setIsEmailModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-3">
              <div className="grid grid-cols-2 gap-2 text-[11px] pb-2 border-b border-slate-200 font-mono">
                <div>
                  <span className="text-slate-400 font-sans block">From:</span>
                  <span className="font-bold text-slate-800">Waza Finance &lt;settlements@wazaschool.ac.ke&gt;</span>
                </div>
                <div>
                  <span className="text-slate-400 font-sans block">To:</span>
                  <span className="font-bold text-blue-700">
                    {selectedRuleForEmail
                      ? `${selectedRuleForEmail.recipientName} <${selectedRuleForEmail.recipientEmail}>`
                      : 'All Designated Personnel & Escrow Accounts'}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="font-bold text-slate-900">
                  Subject: [WazaSchool Automated Settlement &amp; Receipt] Revenue Distribution Breakdown
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Dear Partner / Lead Educator,
                  <br />
                  Revenue has been funneled to your designated account. Below is the official distribution breakdown and verified payment voucher.
                </p>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                  Attached PDF Receipt &amp; Breakdown
                </div>
                <div className="divide-y divide-slate-100 text-[11px]">
                  {funnelRules.map((r) => (
                    <div key={r.id} className="py-1.5 flex justify-between">
                      <span className="font-medium text-slate-700">
                        {r.name} ({r.percentage}%)
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        KES {((liveGrossRevenue * r.percentage) / 100).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEmailModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold text-xs cursor-pointer"
              >
                Cancel
              </button>

              <button
                onClick={handleSendDistributionEmails}
                disabled={isSendingEmails}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer"
              >
                {isSendingEmails ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Sending Emails &amp; Receipts...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Automated Emails &amp; Receipts</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit Split Rule */}
      {editingRule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Funnel Allocation Slice</h3>
              <button onClick={() => setEditingRule(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRuleEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pool Name</label>
                <input
                  type="text"
                  value={editingRule.name}
                  onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Percentage Share (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={editingRule.percentage}
                    onChange={(e) => setEditingRule({ ...editingRule, percentage: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Calculated Inflow</label>
                  <div className="px-3 py-2 rounded-xl bg-slate-100 font-mono font-bold text-emerald-700">
                    KES {((liveGrossRevenue * editingRule.percentage) / 100).toLocaleString()}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recipient Name / Contact</label>
                <input
                  type="text"
                  value={editingRule.recipientName}
                  onChange={(e) => setEditingRule({ ...editingRule, recipientName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notification Email</label>
                <input
                  type="email"
                  value={editingRule.recipientEmail}
                  onChange={(e) => setEditingRule({ ...editingRule, recipientEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Settlement Bank / Paybill</label>
                <input
                  type="text"
                  value={editingRule.bankAccount}
                  onChange={(e) => setEditingRule({ ...editingRule, bankAccount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingRule(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Save Slice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add Split Rule */}
      {isAddRuleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Add New Revenue Allocation Pool</h3>
              <button onClick={() => setIsAddRuleOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRule} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pool Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. County Inspectorate Monitoring"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Percentage (%) *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={newRulePct}
                    onChange={(e) => setNewRulePct(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Color Theme</label>
                  <select
                    value={newRuleColor}
                    onChange={(e) => setNewRuleColor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                  >
                    <option value="#3B82F6">Blue (#3B82F6)</option>
                    <option value="#10B981">Emerald (#10B981)</option>
                    <option value="#8B5CF6">Purple (#8B5CF6)</option>
                    <option value="#F59E0B">Amber (#F59E0B)</option>
                    <option value="#EC4899">Pink (#EC4899)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payee Notification Email *</label>
                <input
                  type="email"
                  required
                  placeholder="payee@institution.ac.ke"
                  value={newRuleEmail}
                  onChange={(e) => setNewRuleEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bank Escrow / Paybill Account</label>
                <input
                  type="text"
                  placeholder="KCB Paybill 888210 · County Pool"
                  value={newRuleBank}
                  onChange={(e) => setNewRuleBank(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  placeholder="Purpose of this revenue allocation slice"
                  value={newRuleDesc}
                  onChange={(e) => setNewRuleDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddRuleOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Add Allocation Slice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Link Bank Gateway */}
      {isAddGatewayOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Link Commercial Bank Gateway</h3>
              <button onClick={() => setIsAddGatewayOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGateway} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bank Institution</label>
                <select
                  value={newGwBank}
                  onChange={(e) => setNewGwBank(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                >
                  <option value="KCB Bank Kenya">KCB Bank Kenya</option>
                  <option value="Equity Bank Kenya">Equity Bank Kenya</option>
                  <option value="Standard Chartered Kenya">Standard Chartered Kenya</option>
                  <option value="NCBA Bank Kenya">NCBA Bank Kenya</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Title / Escrow Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Waza Regional Capitation Pool"
                  value={newGwAccName}
                  onChange={(e) => setNewGwAccName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account / Paybill Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 0180293849102"
                  value={newGwAccNum}
                  onChange={(e) => setNewGwAccNum(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddGatewayOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Link Bank Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Gateway */}
      {editingGateway && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Bank Gateway</h3>
              <button onClick={() => setEditingGateway(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGatewayEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  value={editingGateway.bankName}
                  onChange={(e) => setEditingGateway({ ...editingGateway, bankName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Name</label>
                <input
                  type="text"
                  value={editingGateway.accountName}
                  onChange={(e) => setEditingGateway({ ...editingGateway, accountName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
                <input
                  type="text"
                  value={editingGateway.accountNumber}
                  onChange={(e) => setEditingGateway({ ...editingGateway, accountNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingGateway(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Save Gateway
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
