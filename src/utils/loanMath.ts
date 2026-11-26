import type { LoanCalculation, LoanInput } from '../types';

export function calculateLoanAffordability(input: LoanInput): LoanCalculation {
  const monthlyIncome = Math.max(1, Number(input.monthlyIncome) || 1);
  const monthlyExpenses = Math.max(0, Number(input.monthlyExpenses) || 0);
  const existingEmis = Math.max(0, Number(input.existingEmis) || 0);
  const loanAmount = Math.max(0, Number(input.loanAmount) || 0);
  const annualInterestRate = Math.max(0, Number(input.annualInterestRate) || 0);
  const tenureMonths = Math.max(1, Math.round(Number(input.tenureMonths) || 1));

  const monthlyRate = annualInterestRate / 12 / 100;
  let monthlyEmi = 0;

  if (loanAmount > 0) {
    if (monthlyRate === 0) {
      monthlyEmi = loanAmount / tenureMonths;
    } else {
      const factor = Math.pow(1 + monthlyRate, tenureMonths);
      monthlyEmi = (loanAmount * monthlyRate * factor) / (factor - 1);
    }
  }

  const totalRepayment = monthlyEmi * tenureMonths;
  const totalInterest = Math.max(0, totalRepayment - loanAmount);
  const totalMonthlyDebt = existingEmis + monthlyEmi;
  const debtToIncomeRatio = (totalMonthlyDebt / monthlyIncome) * 100;
  const disposableAfterEmi = monthlyIncome - monthlyExpenses - totalMonthlyDebt;

  const riskFlags: string[] = [];

  if (debtToIncomeRatio > 50) {
    riskFlags.push(
      'Total monthly EMIs exceed 50% of your income — high risk of falling behind on repayments.'
    );
  } else if (debtToIncomeRatio > 38) {
    riskFlags.push(
      'Total monthly EMIs take up 38%–50% of your income, leaving narrow room for sudden expenses.'
    );
  }

  if (disposableAfterEmi < 0) {
    riskFlags.push(
      'Monthly expenses plus EMIs exceed your monthly income. This loan is unaffordable at current terms.'
    );
  } else if (disposableAfterEmi < monthlyIncome * 0.1) {
    riskFlags.push(
      'Less than 10% of your monthly income remains after expenses and EMIs for medical or family emergencies.'
    );
  }

  if (annualInterestRate > 24) {
    riskFlags.push(
      'Interest rate exceeds 24% per year — check cooperative banks or government schemes for cheaper credit.'
    );
  } else if (annualInterestRate > 16) {
    riskFlags.push(
      'Interest rate is relatively high; ask the lender whether it is reducing-balance or flat rate.'
    );
  }

  if (loanAmount > 0 && totalInterest > loanAmount * 0.6) {
    riskFlags.push(
      'Total interest paid over the full tenure exceeds 60% of the borrowed loan amount.'
    );
  }

  let affordabilityLevel: LoanCalculation['affordabilityLevel'] = 'comfortable';
  let affordabilityLabel = 'Affordable — Within Safe Limits';

  if (disposableAfterEmi < 0 || debtToIncomeRatio > 50) {
    affordabilityLevel = 'high_risk';
    affordabilityLabel = 'High Risk — Unaffordable';
  } else if (
    debtToIncomeRatio > 38 ||
    disposableAfterEmi < monthlyIncome * 0.12 ||
    annualInterestRate > 24
  ) {
    affordabilityLevel = 'caution';
    affordabilityLabel = 'Caution — Tight Monthly Budget';
  }

  return {
    monthlyEmi: Math.round(monthlyEmi),
    totalInterest: Math.round(totalInterest),
    totalRepayment: Math.round(totalRepayment),
    totalMonthlyDebt: Math.round(totalMonthlyDebt),
    debtToIncomeRatio: Number(debtToIncomeRatio.toFixed(1)),
    disposableAfterEmi: Math.round(disposableAfterEmi),
    affordabilityLevel,
    affordabilityLabel,
    riskFlags,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
