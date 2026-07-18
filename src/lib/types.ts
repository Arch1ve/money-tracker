export type Quality = "bad" | "necessary" | "normal";

export type Period = "week" | "month" | "quarter" | "year";

export interface Category {
  id: number;
  name: string;
  parentId: number | null;
  quality: Quality;
  color: string | null;
  isSystem: boolean;
  createdAt: string;
  children?: Category[];
  transactionCount?: number;
}

export interface Transaction {
  id: number;
  fingerprint: string;
  operationDate: string;
  paymentDate: string | null;
  cardNumber: string | null;
  status: string;
  amount: number;
  currency: string;
  paymentAmount: number | null;
  paymentCurrency: string | null;
  cashback: number | null;
  bankCategory: string | null;
  mcc: string | null;
  description: string;
  merchant: string;
  categoryId: number | null;
  quality: Quality | null;
  customLabel: string | null;
  isTransfer: boolean;
  excluded: boolean;
  importId: number | null;
  createdAt: string;
  categoryName?: string | null;
  categoryQuality?: Quality | null;
}

export interface Rule {
  id: number;
  name: string;
  matchField: "description" | "merchant" | "bank_category";
  matchType: "exact" | "contains" | "starts_with";
  matchValue: string;
  categoryId: number | null;
  quality: Quality | null;
  customLabel: string | null;
  exclude: boolean;
  priority: number;
  enabled: boolean;
  createdAt: string;
  categoryName?: string | null;
}

export interface ImportBatch {
  id: number;
  filename: string;
  importedAt: string;
  rowsTotal: number;
  rowsAdded: number;
  rowsSkipped: number;
}

export interface MerchantSpend {
  merchant: string;
  total: number;
  count: number;
  avgAmount: number;
  lastDate: string;
}

export interface AnalyticsSummary {
  totalExpense: number;
  totalIncome: number;
  net: number;
  byQuality: { quality: Quality; total: number; count: number }[];
  byCategory: { categoryId: number | null; name: string; quality: Quality | null; total: number; count: number }[];
  timeline: { date: string; expense: number; income: number }[];
  topMerchants: MerchantSpend[];
}
