export interface BudgetItem {
  id: number;
  description: string;
  unitPrice: number;
  quantity: number;
  total: number;
  location?: string;
  technicalSpecs?: string;
}

export interface StoreBudget {
  storeName: string;
  items: BudgetItem[];
  grandTotal: number;
  observations?: string;
}

export interface BudgetComparison {
  stores: StoreBudget[];
}
