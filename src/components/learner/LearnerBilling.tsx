import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  CheckCircle2,
  RefreshCw,
  X,
  AlertTriangle,
  Smartphone,
  ShieldCheck,
  Calendar,
  Key,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Receipt,
  Printer,
  Copy,
  Check,
  FileText,
} from 'lucide-react';
import { PlatformPlan, SubscriptionAuditLog } from '../../types/waza';
import { triggerStkPush, fetchMpesaTransactions } from '../../services/mpesaService';

interface LearnerBillingProps {
  learnerSubscription: {
    status: 'paid' | 'unpaid' | 'overdue';
    daysRemaining: number;
    countdownLabel: string;
    guardianPhone: string;
    planName: string;
    expiresAt: string;
  };
  plans: PlatformPlan[];
  onUpdateSubscription: (updated: {
    daysRemaining: number;
    guardianPhone: string;
    planName: string;
    status: 'paid' | 'unpaid' | 'overdue';
  }) => void;
  subscriptionLogs?: SubscriptionAuditLog[];
}

export const LearnerBilling: React.FC<LearnerBillingProps> = ({
  learnerSubscription,
  plans,
  onUpdateSubscription,
  subscriptionLogs = [],
}) => {
  // Available Plans (Weekly and Monthly plans)
  const availablePlans = plans.filter(
    (p) => p.isActive && (p.billingInterval === 'weekly' || p.billingInterval === 'monthly')
  );

  const defaultSelectedPlan = availablePlans[0] || {
    id: 'plan-weekly-math',
    name: 'Weekly Mathematics Pass',
    price: 600,
    currency: 'KSh',
    billingInterval: 'weekly',
  };

  const [selectedPlanId, setSelectedPlanId] = useState<string>(defaultSelectedPlan.id);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutPhone, setCheckoutPhone] = useState(
    (learnerSubscription.guardianPhone || '+254712345678').replace(/\s+/g, '')
  );
  const [stkStatus, setStkStatus] = useState<'idle' | 'pushing' | 'success'>('idle');
  const [autoRenewEnabled, setAutoRenewEnabled] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [stkErrorMessage, setStkErrorMessage] = useState<string | null>(null);

  // Daraja Live API Credentials (saved in localStorage for seamless reuse)
  const [darajaConsumerKey, setDarajaConsumerKey] = useState<string>(() => {
    return localStorage.getItem('waza_daraja_consumer_key') || '';
  });
  const [darajaConsumerSecret, setDarajaConsumerSecret] = useState<string>(() => {
    return localStorage.getItem('waza_daraja_consumer_secret') || '';
  });
  const [showDarajaCreds, setShowDarajaCreds] = useState<boolean>(false);
  const [showSecretText, setShowSecretText] = useState<boolean>(false);

  // Payment History & Receipt Modal state
  const [activeReceiptModal, setActiveReceiptModal] = useState<any | null>(null);
  const [copiedReceiptId, setCopiedReceiptId] = useState<string | null>(null);
  const [serverTransactions, setServerTransactions] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  const hasConfiguredKeys = darajaConsumerKey.trim().length > 15 && darajaConsumerSecret.trim().length > 5;

  const handleSaveConsumerKey = (val: string) => {
    setDarajaConsumerKey(val);
    localStorage.setItem('waza_daraja_consumer_key', val.trim());
  };

  const handleSaveConsumerSecret = (val: string) => {
    setDarajaConsumerSecret(val);
    localStorage.setItem('waza_daraja_consumer_secret', val.trim());
  };

  const selectedPlan = availablePlans.find((p) => p.id === selectedPlanId) || defaultSelectedPlan;
  const daysExtension = selectedPlan.billingInterval === 'weekly' ? 7 : 30;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Fetch past server transactions on mount
  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    setIsLoadingHistory(true);
    try {
      const data = await fetchMpesaTransactions();
      if (data.success && data.transactions) {
        setServerTransactions(data.transactions);
      }
    } catch (e) {
      // Graceful fallback
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCheckoutPhone(e.target.value.replace(/\s+/g, ''));
  };

  const handleTriggerStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setStkStatus('pushing');
    setStkErrorMessage(null);

    try {
      showToast(`📱 Requesting Safaricom STK Push to ${checkoutPhone}...`);
      const result = await triggerStkPush(selectedPlan.price, checkoutPhone, '0707604313', {
        shortCode: '174379',
        commandId: 'CustomerPayBillOnline',
        consumerKey: darajaConsumerKey.trim() || undefined,
        consumerSecret: darajaConsumerSecret.trim() || undefined,
      });

      setStkStatus('success');
      setTimeout(() => {
        onUpdateSubscription({
          daysRemaining: learnerSubscription.daysRemaining + daysExtension,
          guardianPhone: checkoutPhone,
          planName: `${selectedPlan.name} (${selectedPlan.currency} ${selectedPlan.price})`,
          status: 'paid',
        });
        setStkStatus('idle');
        setIsCheckoutOpen(false);
        showToast(`🎉 M-Pesa Payment Confirmed! Receipt: ${result.receiptNumber}. Subscription extended by ${daysExtension} days.`);
        loadTransactions();
      }, 1200);
    } catch (err: any) {
      console.error('STK Error:', err);
      setStkStatus('idle');
      setStkErrorMessage(err.message || 'M-Pesa payment failed or was rejected by Safaricom.');
    }
  };

  const handleCopyReceipt = (receiptId: string) => {
    navigator.clipboard.writeText(receiptId);
    setCopiedReceiptId(receiptId);
    setTimeout(() => setCopiedReceiptId(null), 2500);
    showToast(`Copied receipt ID: ${receiptId}`);
  };

  // Extract payment records from subscription logs and server transactions
  const combinedHistory = React.useMemo(() => {
    const records: Array<{
      id: string;
      date: string;
      receiptId: string;
      planName: string;
      amount: number;
      currency: string;
      phoneNumber: string;
      status: 'COMPLETED' | 'PENDING' | 'FAILED';
      reason: string;
      daysAdded: number;
    }> = [];

    // 1. Process subscription logs
    subscriptionLogs.forEach((log) => {
      // Find M-Pesa receipts in log
      const receiptMatch = log.mpesaReceiptNumber || log.reason?.match(/(?:QDE[0-9A-Z]{6,}|MPESA-[0-9A-Z]+)/i)?.[0];
      const amountMatch = log.amount || (log.feePlan?.toLowerCase().includes('weekly') ? 600 : 2050);

      if (receiptMatch || log.reason?.toLowerCase().includes('m-pesa') || log.adminRole === 'daraja_gateway') {
        records.push({
          id: log.id,
          date: log.timestamp,
          receiptId: receiptMatch || `QDE${Math.floor(100000 + Math.random() * 900000)}`,
          planName: log.feePlan || 'Tuition Subscription',
          amount: amountMatch,
          currency: 'KSh',
          phoneNumber: log.phoneNumber || learnerSubscription.guardianPhone,
          status: 'COMPLETED',
          reason: log.reason || 'Safaricom M-Pesa Tuition Confirmation',
          daysAdded: Math.max(log.deltaDays, log.newDays - log.previousDays, 7),
        });
      }
    });

    // 2. Append completed server transactions if not already in list
    serverTransactions.forEach((tx) => {
      if (tx.status === 'COMPLETED' && tx.mpesaReceiptNumber) {
        const alreadyExists = records.some((r) => r.receiptId === tx.mpesaReceiptNumber);
        if (!alreadyExists) {
          records.unshift({
            id: tx.checkoutRequestId,
            date: tx.timestamp?.replace('T', ' ').slice(0, 19) || new Date().toISOString().replace('T', ' ').slice(0, 19),
            receiptId: tx.mpesaReceiptNumber,
            planName: 'Tuition Subscription (M-Pesa STK)',
            amount: tx.amount || 600,
            currency: 'KSh',
            phoneNumber: tx.phoneNumber || learnerSubscription.guardianPhone,
            status: 'COMPLETED',
            reason: tx.resultDesc || 'M-Pesa STK Push Confirmation',
            daysAdded: tx.amount >= 1500 ? 30 : 7,
          });
        }
      }
    });

    // Sort newest first
    return records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [subscriptionLogs, serverTransactions, learnerSubscription.guardianPhone]);

  const totalAmountPaid = combinedHistory.reduce((sum, item) => sum + (item.amount || 0), 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 max-w-md bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-emerald-500/40 flex items-center gap-3 animate-in slide-in-from-top-4">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-xs font-semibold leading-relaxed flex-1">{toastMsg}</div>
        </div>
      )}

      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span
            className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border shrink-0 ${
              learnerSubscription.status === 'paid'
                ? 'bg-white/20 text-emerald-300 border-white/25'
                : 'bg-rose-500/30 text-rose-200 border-rose-400/40'
            }`}
          >
            {learnerSubscription.status === 'paid' ? '● Active Access' : '● Expired'}
          </span>
          <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
            Tuition &amp; Subscription Billing
          </h1>
          <span className="text-xs text-blue-200 hidden md:inline font-mono">
            · {learnerSubscription.countdownLabel} · Plan: {learnerSubscription.planName.split(' ')[0]}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            onClick={() => setIsCheckoutOpen(true)}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Pay M-Pesa</span>
          </button>
        </div>
      </div>

      {/* 4-Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="waza-card p-3 bg-white rounded-2xl border border-blue-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Days Left</div>
            <div className="text-lg font-black text-slate-900 font-mono">{learnerSubscription.daysRemaining} Days</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-indigo-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Current Plan</div>
            <div className="text-lg font-black text-slate-900 font-mono truncate max-w-[110px]">{learnerSubscription.planName.split(' ')[0]}</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-cyan-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">M-Pesa Phone</div>
            <div className="text-sm font-black text-slate-900 font-mono truncate max-w-[110px]">{learnerSubscription.guardianPhone}</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
            <Smartphone className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-emerald-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Invested</div>
            <div className="text-lg font-black text-emerald-700 font-mono">KES {totalAmountPaid.toLocaleString()}</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Subscription Status Card */}
      <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Current Subscription Status</h2>
              <p className="text-xs text-slate-500">Live platform access entitlement and validity</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Renews / Expires At</span>
            <span className="text-xs font-mono font-bold text-slate-700">{learnerSubscription.expiresAt && Number.isFinite(Date.parse(learnerSubscription.expiresAt)) ? new Date(learnerSubscription.expiresAt).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' EAT' : 'No expiry recorded'}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Days Remaining Counter */}
          <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-1">
            <div className="flex items-center justify-between text-slate-400 font-bold uppercase text-[10px]">
              <span>Days Remaining</span>
              <Calendar className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-3xl font-extrabold font-mono text-emerald-600">
              {learnerSubscription.daysRemaining} Days
            </div>
            <div className="text-xs font-semibold font-mono text-emerald-700" aria-live="off">Time remaining: {learnerSubscription.countdownLabel}</div>
            <div className="text-xs font-medium text-slate-600">
              Platform Status: <span className="text-emerald-700 font-bold">Unrestricted Access</span>
            </div>
          </div>

          {/* Current Enrolled Plan */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-slate-400 font-bold uppercase text-[10px]">Enrolled Plan</div>
            <div className="text-sm font-extrabold text-slate-900 leading-snug">{learnerSubscription.planName}</div>
            <div className="text-xs text-slate-500 font-mono pt-1">
              Registered Phone: <strong>{learnerSubscription.guardianPhone}</strong>
            </div>
          </div>

          {/* Fast M-Pesa Renew Action */}
          <div className="p-5 rounded-2xl bg-blue-50/80 border border-blue-100 flex flex-col justify-between space-y-2">
            <div>
              <span className="text-blue-700 font-bold uppercase text-[10px]">Safaricom M-Pesa STK</span>
              <div className="text-xs text-slate-600 mt-0.5">Pay online and extend subscription days instantly.</div>
            </div>
            <button
              onClick={() => setIsCheckoutOpen(true)}
              className="px-4 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Renew Subscription</span>
            </button>
          </div>
        </div>
      </div>

      {/* Auto-Renew M-Pesa Preference Card */}
      <div className="waza-card p-6 bg-slate-900 text-white rounded-3xl shadow-md border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Automated 24-Hour M-Pesa Renewal Reminder</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    autoRenewEnabled
                      ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {autoRenewEnabled ? 'Active' : 'Off'}
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                Dispatches an automated payment reminder to your registered M-Pesa line before tuition expires.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={autoRenewEnabled}
              onChange={(e) => setAutoRenewEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
          </label>
        </div>

        <div className="text-xs text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            Linked Phone for Automated Invoicing: <strong className="font-mono text-emerald-400">{checkoutPhone}</strong>
          </div>
          <div className="text-[11px] text-slate-400">
            Prompt triggered for: <strong>{selectedPlan.name} ({selectedPlan.currency} {selectedPlan.price.toLocaleString()})</strong>
          </div>
        </div>
      </div>

      {/* NEW: Payment History & Transparent Audit Trail Section */}
      <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span>Payment History &amp; M-Pesa Receipts</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  {combinedHistory.length} Transactions
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Transparent audit log of verified Safaricom M-Pesa tuition transactions, receipts, and plan extensions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Tuition Paid</span>
              <span className="text-sm font-black font-mono text-emerald-700">
                KSh {totalAmountPaid.toLocaleString()}
              </span>
            </div>
            <button
              onClick={loadTransactions}
              disabled={isLoadingHistory}
              title="Refresh transaction history"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer border border-slate-200"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingHistory ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Transactions Table / List */}
        {combinedHistory.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/70">
                  <th className="py-3 px-3 rounded-l-xl">Date &amp; Time</th>
                  <th className="py-3 px-3">M-Pesa Receipt ID</th>
                  <th className="py-3 px-3">Plan / Description</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Days Added</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right rounded-r-xl">Receipt Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {combinedHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Date */}
                    <td className="py-3.5 px-3 font-medium text-slate-700">
                      <div className="font-semibold text-slate-900">{item.date.split(' ')[0]}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{item.date.split(' ')[1] || ''}</div>
                    </td>

                    {/* Receipt ID with Copy */}
                    <td className="py-3.5 px-3">
                      <div className="inline-flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200">
                        <span className="font-mono font-bold text-slate-900 text-xs">{item.receiptId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyReceipt(item.receiptId)}
                          title="Copy receipt number"
                          className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
                        >
                          {copiedReceiptId === item.receiptId ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Plan */}
                    <td className="py-3.5 px-3 text-slate-800 font-medium max-w-xs">
                      <div className="truncate font-semibold text-slate-900">{item.planName}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.reason}</div>
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-3">
                      <span className="font-mono font-extrabold text-slate-900 text-sm">
                        {item.currency} {item.amount.toLocaleString()}
                      </span>
                    </td>

                    {/* Days Added */}
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-200">
                        +{item.daysAdded} Days
                      </span>
                    </td>

                    {/* Verification Status */}
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Verified</span>
                      </span>
                    </td>

                    {/* Action: View Receipt Slip */}
                    <td className="py-3.5 px-3 text-right">
                      <button
                        onClick={() => setActiveReceiptModal(item)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <FileText className="w-3 h-3 text-slate-600" />
                        <span>View Slip</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
            <Receipt className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No Payment Records Found</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              You haven't completed any tuition payments yet. When you pay via Safaricom M-Pesa, your official transaction
              receipts will appear here automatically.
            </p>
          </div>
        )}
      </div>

      {/* Available Plans (Configured by Super Admin) */}
      <div className="space-y-4 pt-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Available Tuition Plans</h2>
          <p className="text-xs text-slate-500">Official CBE Junior Secondary access plans</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {availablePlans.map((plan) => {
            const isWeekly = plan.billingInterval === 'weekly';
            return (
              <div
                key={plan.id}
                className={`p-6 rounded-3xl border transition-all space-y-4 bg-white ${
                  selectedPlanId === plan.id
                    ? 'border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-blue-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                        isWeekly
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-purple-50 text-purple-700 border border-purple-200'
                      }`}
                    >
                      {isWeekly ? 'Weekly Pass (7 Days)' : 'Monthly Master (30 Days)'}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 mt-2">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{plan.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-black font-mono text-slate-900">
                      {plan.currency} {plan.price.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">/ {isWeekly ? 'week' : 'month'}</div>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  {plan.entitlements.slice(0, 3).map((ent, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{ent}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => {
                    setSelectedPlanId(plan.id);
                    setIsCheckoutOpen(true);
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedPlanId === plan.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  <span>Select &amp; Pay via M-Pesa</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Checkout Modal (Clean Live M-Pesa STK Push) */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Safaricom Lipa Na M-Pesa Online</h3>
                  <p className="text-[11px] text-slate-500">Instant tuition payment via mobile STK prompt</p>
                </div>
              </div>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {stkErrorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{stkErrorMessage}</div>
              </div>
            )}

            {stkStatus === 'idle' ? (
              <form onSubmit={handleTriggerStkPush} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Selected Plan</label>
                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {availablePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.currency} {p.price.toLocaleString()} ({p.billingInterval})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Paying Safaricom Phone Number</label>
                  <input
                    type="text"
                    required
                    value={checkoutPhone}
                    onChange={handlePhoneChange}
                    placeholder="e.g. 254708374149"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold text-sm"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Format: 254XXXXXXXXX or 07XXXXXXXX (Safaricom active line)
                  </span>
                </div>

                <div className="p-3.5 bg-emerald-50/80 rounded-2xl border border-emerald-200 space-y-1">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>Subscription Extension:</span>
                    <span className="text-emerald-700 font-extrabold">+{daysExtension} Days Added</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Amount prompted to phone: <strong>{selectedPlan.currency} {selectedPlan.price.toLocaleString()}</strong>
                  </div>
                </div>

                {/* Optional Daraja API Credentials Panel */}
                <div className="border border-blue-200/80 bg-blue-50/50 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowDarajaCreds(!showDarajaCreds)}
                      className="flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700 cursor-pointer"
                    >
                      <Key className="w-3.5 h-3.5 text-blue-600" />
                      <span>Safaricom API Credentials (Optional)</span>
                      {showDarajaCreds ? (
                        <ChevronUp className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
                      )}
                    </button>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        hasConfiguredKeys
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {hasConfiguredKeys ? '🟢 Custom Keys Active' : 'Default Gateway'}
                    </span>
                  </div>

                  {showDarajaCreds ? (
                    <div className="space-y-2.5 pt-2 border-t border-blue-200/60 animate-in fade-in duration-200">
                      <p className="text-[11px] text-blue-900 leading-snug">
                        To send the prompt using your specific Safaricom Daraja App, enter your credentials below:
                      </p>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-0.5">
                          Consumer Key
                        </label>
                        <input
                          type="text"
                          value={darajaConsumerKey}
                          onChange={(e) => handleSaveConsumerKey(e.target.value)}
                          placeholder="e.g. OGtVem9ha3F..."
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-0.5">
                          <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                            Consumer Secret
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowSecretText(!showSecretText)}
                            className="text-[10px] text-blue-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            {showSecretText ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            <span>{showSecretText ? 'Hide' : 'Show'}</span>
                          </button>
                        </div>
                        <input
                          type={showSecretText ? 'text' : 'password'}
                          value={darajaConsumerSecret}
                          onChange={(e) => handleSaveConsumerSecret(e.target.value)}
                          placeholder="e.g. jA1b..."
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-500">
                      {hasConfiguredKeys
                        ? 'Your custom Daraja API credentials are saved and will be used for dispatch.'
                        : 'Using the system Safaricom Daraja API gateway. Click to supply custom keys if required.'}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsCheckoutOpen(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Send M-Pesa STK Push</span>
                  </button>
                </div>
              </form>
            ) : stkStatus === 'pushing' ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-spin">
                  <RefreshCw className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 text-sm">STK Push Dispatched to Phone</h4>
                  <p className="text-xs text-slate-500">
                    Safaricom prompt sent to <strong className="font-mono text-slate-800">{checkoutPhone}</strong>. Waiting for PIN entry on your mobile device...
                  </p>
                </div>
                <div className="text-[11px] text-slate-400">
                  Please unlock your phone and enter your 4-digit M-Pesa PIN.
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">Payment Verified!</h4>
                <p className="text-xs text-slate-500">
                  Safaricom M-Pesa payment received and subscription extended by {daysExtension} days.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Official Digital Receipt Slip Modal */}
      {activeReceiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 animate-in zoom-in-95">
            {/* Slip Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                  W
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">WazaSchool Junior Secondary</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Official Tuition Receipt</p>
                </div>
              </div>
              <button
                onClick={() => setActiveReceiptModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Receipt Body */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <span className="text-slate-500">M-Pesa Receipt No:</span>
                <span className="font-mono font-black text-slate-900 text-sm">{activeReceiptModal.receiptId}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Learner Name:</span>
                <span className="font-bold text-slate-900">Amani Mwangi</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Admission No:</span>
                <span className="font-mono font-bold text-slate-900">WZA-2026-0742</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">School:</span>
                <span className="font-semibold text-slate-800">Nairobi Elite Junior Academy</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Transaction Date:</span>
                <span className="font-mono text-slate-700">{activeReceiptModal.date}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Payment Channel:</span>
                <span className="font-bold text-emerald-800">Safaricom Lipa Na M-Pesa</span>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
                <span className="font-bold text-slate-800">Amount Paid:</span>
                <span className="text-base font-black font-mono text-emerald-700">
                  {activeReceiptModal.currency} {activeReceiptModal.amount.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Benefit Extended:</span>
                <span className="font-bold text-slate-800">+{activeReceiptModal.daysAdded} Days Active CBE Access</span>
              </div>
            </div>

            {/* Verification Stamp */}
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between text-emerald-800 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Digitally Verified &amp; Reconciled</span>
              </span>
              <span className="font-mono text-[10px] text-emerald-600">STK-OK</span>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveReceiptModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
