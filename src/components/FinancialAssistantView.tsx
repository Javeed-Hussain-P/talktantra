import { useMemo, useState } from 'react';
import {
  Calculator,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Volume2,
  Square,
  Loader2,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import type {
  FinancialAdviceResult,
  LoanInput,
  SupportedLanguage,
} from '../types';
import { calculateLoanAffordability, formatINR } from '../utils/loanMath';
import { speakText, stopAllSpeech } from '../utils/speech';
import { fetchApiJson } from '../utils/api';
import { getTranslations } from '../utils/i18n';
import { CoinsChartIllustration, RepaymentChart } from './Illustrations';

interface FinancialAssistantViewProps {
  language: SupportedLanguage;
  onAskVoiceAboutLoan: (contextSummary: string) => void;
}

export function FinancialAssistantView({
  language,
  onAskVoiceAboutLoan,
}: FinancialAssistantViewProps) {
  const [form, setForm] = useState<LoanInput>({
    monthlyIncome: 32000,
    monthlyExpenses: 14000,
    existingEmis: 2000,
    loanAmount: 150000,
    annualInterestRate: 14,
    tenureMonths: 36,
    loanPurpose: 'Small Business / Shop Equipment',
  });
  const [tenureUnit, setTenureUnit] = useState<'months' | 'years'>('months');
  const [aiAdvice, setAiAdvice] = useState<FinancialAdviceResult | null>(null);
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  const calc = useMemo(() => calculateLoanAffordability(form), [form]);

  function updateField<K extends keyof LoanInput>(key: K, value: LoanInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setAiAdvice(null);
  }

  async function handleGetAdvice() {
    setErrorMessage('');
    setIsLoadingAdvice(true);
    stopAllSpeech();
    setIsSpeaking(false);

    try {
      const data = await fetchApiJson<FinancialAdviceResult>('/api/financial/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, language }),
      });
      setAiAdvice(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to generate financial advice right now.'
      );
    } finally {
      setIsLoadingAdvice(false);
    }
  }

  async function handleListenAdvice() {
    const text =
      aiAdvice?.voiceSummaryScript ||
      `Your estimated monthly EMI is ${formatINR(calc.monthlyEmi)}. Total repayment is ${formatINR(calc.totalRepayment)}. Risk level: ${calc.affordabilityLabel}.`;

    if (isSpeaking) {
      stopAllSpeech();
      setIsSpeaking(false);
      return;
    }

    await speakText(text, language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }

  const principalShare =
    calc.totalRepayment > 0
      ? Math.round((form.loanAmount / calc.totalRepayment) * 100)
      : 100;
  const interestShare = Math.max(0, 100 - principalShare);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E5E7F0] rounded-2xl shadow-xs p-6 flex items-start gap-3.5">
        <span className="w-11 h-11 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
          <Calculator className="w-6 h-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-bold font-display text-[#1B1642]">
            {getTranslations(language).modules.financeTitle}
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {getTranslations(language).modules.financeSubtitle}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <div className="lg:col-span-6 bg-white border border-[#E5E7F0] rounded-2xl shadow-xs p-6 space-y-5">
          <h2 className="text-lg font-bold font-display text-[#1B1642]">Your Household &amp; Loan Numbers</h2>

          <div className="space-y-1.5">
            <label htmlFor="loan-purpose" className="block text-sm font-semibold text-slate-800">
              Loan Purpose
            </label>
            <input
              id="loan-purpose"
              type="text"
              value={form.loanPurpose}
              onChange={(e) => updateField('loanPurpose', e.target.value)}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="monthly-income" className="block text-sm font-semibold text-slate-800">
                Monthly Income (₹)
              </label>
              <input
                id="monthly-income"
                type="number"
                min={500}
                step={500}
                value={form.monthlyIncome}
                onChange={(e) => updateField('monthlyIncome', Math.max(1, Number(e.target.value)))}
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-white border border-slate-300 font-mono text-base tabular-nums text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="monthly-expenses" className="block text-sm font-semibold text-slate-800">
                Monthly Living Expenses (₹)
              </label>
              <input
                id="monthly-expenses"
                type="number"
                min={0}
                step={500}
                value={form.monthlyExpenses}
                onChange={(e) =>
                  updateField('monthlyExpenses', Math.max(0, Number(e.target.value)))
                }
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-white border border-slate-300 font-mono text-base tabular-nums text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="existing-emis" className="block text-sm font-semibold text-slate-800">
                Existing Monthly EMIs (₹)
              </label>
              <input
                id="existing-emis"
                type="number"
                min={0}
                step={250}
                value={form.existingEmis}
                onChange={(e) => updateField('existingEmis', Math.max(0, Number(e.target.value)))}
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-white border border-slate-300 font-mono text-base tabular-nums text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="loan-amount" className="block text-sm font-semibold text-slate-800">
                New Loan Amount (₹)
              </label>
              <input
                id="loan-amount"
                type="number"
                min={1000}
                step={5000}
                value={form.loanAmount}
                onChange={(e) => updateField('loanAmount', Math.max(1000, Number(e.target.value)))}
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-white border border-slate-300 font-mono text-base tabular-nums text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="interest-rate" className="block text-sm font-semibold text-slate-800">
                Annual Interest Rate (% p.a.)
              </label>
              <input
                id="interest-rate"
                type="number"
                min={0}
                max={120}
                step={0.5}
                value={form.annualInterestRate}
                onChange={(e) =>
                  updateField(
                    'annualInterestRate',
                    Math.min(120, Math.max(0, Number(e.target.value)))
                  )
                }
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-white border border-slate-300 font-mono text-base tabular-nums text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="loan-tenure" className="block text-sm font-semibold text-slate-800">
                  Tenure ({tenureUnit === 'months' ? 'Months' : 'Years'})
                </label>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setTenureUnit('months')}
                    className={`px-2 py-0.5 rounded-md ${
                      tenureUnit === 'months' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Mo
                  </button>
                  <button
                    type="button"
                    onClick={() => setTenureUnit('years')}
                    className={`px-2 py-0.5 rounded-md ${
                      tenureUnit === 'years' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Yr
                  </button>
                </div>
              </div>
              <input
                id="loan-tenure"
                type="number"
                min={1}
                max={tenureUnit === 'months' ? 480 : 40}
                value={
                  tenureUnit === 'months'
                    ? form.tenureMonths
                    : Number((form.tenureMonths / 12).toFixed(1))
                }
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value));
                  updateField(
                    'tenureMonths',
                    tenureUnit === 'months' ? Math.min(480, Math.round(val)) : Math.min(480, Math.round(val * 12))
                  );
                }}
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-white border border-slate-300 font-mono text-base tabular-nums text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            disabled={isLoadingAdvice}
            onClick={() => void handleGetAdvice()}
            className="w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-sm font-semibold shadow-md shadow-purple-600/20 hover:from-[#5B21B6] hover:to-[#6D28D9] active:scale-[0.99] disabled:opacity-50 transition-all"
          >
            {isLoadingAdvice ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Evaluating Financial Safety...</span>
              </>
            ) : (
              <>
                <Calculator className="w-5 h-5" aria-hidden="true" />
                <span>Get AI Safety Review & Voice Advice</span>
              </>
            )}
          </button>
        </div>

        {/* Live Calculation & Risk Analysis */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-xs p-6 space-y-5">
            {/* Verdict Banner */}
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 ${
                calc.affordabilityLevel === 'comfortable'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : calc.affordabilityLevel === 'caution'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {calc.affordabilityLevel === 'comfortable' ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              ) : calc.affordabilityLevel === 'caution' ? (
                <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="flex-1">
                <p className="text-base font-bold">{calc.affordabilityLabel}</p>
                <p className="text-sm mt-0.5">
                  Debt-to-Income Ratio:{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {calc.debtToIncomeRatio}%
                  </span>{' '}
                  · Monthly Buffer Remaining:{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {formatINR(calc.disposableAfterEmi)}
                  </span>
                </p>
              </div>
              <CoinsChartIllustration className="hidden sm:block w-28 h-[76px] shrink-0 self-center" />
            </div>

            {/* Key Figures Grid */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-xl bg-[#1749F5]/[0.06] border border-[#1749F5]/20">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1749F5]">
                  Monthly EMI
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#101B35] mt-1">
                  {formatINR(calc.monthlyEmi)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  Total Interest Payable
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#101B35] mt-1">
                  {formatINR(calc.totalInterest)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  Total Repayment
                </p>
                <p className="text-xl font-bold font-mono tabular-nums text-[#101B35] mt-1">
                  {formatINR(calc.totalRepayment)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  All Monthly EMIs Combined
                </p>
                <p className="text-xl font-bold font-mono tabular-nums text-[#101B35] mt-1">
                  {formatINR(calc.totalMonthlyDebt)}
                </p>
              </div>
            </div>

            {/* Principal vs Interest Visual Bar */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#101B35]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1749F5]" />
                  Principal:{' '}
                  <span className="font-mono tabular-nums">{principalShare}%</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Interest:{' '}
                  <span className="font-mono tabular-nums">{interestShare}%</span>
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-amber-300/80 overflow-hidden flex">
                <div
                  className="bg-[#1749F5] h-full transition-all duration-300"
                  style={{ width: `${principalShare}%` }}
                />
              </div>
            </div>

            {/* Year-by-year repayment graph */}
            <RepaymentChart
              loanAmount={form.loanAmount}
              annualInterestRate={form.annualInterestRate}
              tenureMonths={form.tenureMonths}
              monthlyEmi={calc.monthlyEmi}
              formatMoney={formatINR}
            />

            {/* Risk Flags */}
            {calc.riskFlags.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <h3 className="text-base font-bold text-slate-900">Financial Risk Warnings</h3>
                <ul className="space-y-2 text-sm sm:text-base text-slate-700">
                  {calc.riskFlags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertTriangle
                        className="w-4 h-4 text-amber-700 shrink-0 mt-1"
                        aria-hidden="true"
                      />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => void handleListenAdvice()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                {isSpeaking ? (
                  <>
                    <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Stop Audio</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Listen to Loan Summary</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskVoiceAboutLoan(
                    `Loan offer for ${form.loanPurpose}: Principal ${formatINR(form.loanAmount)} at ${form.annualInterestRate}% for ${form.tenureMonths} months. EMI is ${formatINR(calc.monthlyEmi)}, monthly income is ${formatINR(form.monthlyIncome)}, remaining buffer is ${formatINR(calc.disposableAfterEmi)} (${calc.affordabilityLabel}).`
                  )
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>Discuss with Voice AI</span>
              </button>
            </div>
          </div>

          {/* AI Plain-Language Advice Card */}
          {aiAdvice && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                Plain-Language Safety Advice
              </h3>
              <p className="text-base text-slate-800 leading-relaxed">
                {aiAdvice.plainLanguageAdvice}
              </p>

              {aiAdvice.questionsToAskLender.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <h4 className="text-base font-bold text-slate-900">
                    Ask the Lender Before Signing
                  </h4>
                  <ul className="space-y-1.5 list-disc list-inside text-sm sm:text-base text-slate-700">
                    {aiAdvice.questionsToAskLender.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              {aiAdvice.saferAlternativeTip && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-sm font-bold text-slate-900">Safer Option to Consider</p>
                  <p className="text-sm sm:text-base text-slate-700 mt-1">
                    {aiAdvice.saferAlternativeTip}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
