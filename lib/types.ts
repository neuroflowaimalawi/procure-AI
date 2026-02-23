// User & Workspace
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: Date;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

// Deals
export interface Deal {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  targetSavings?: number;
  status: 'active' | 'completed' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

// Quotes
export interface Quote {
  id: string;
  dealId: string;
  vendor: ExtractedVendorData;
  sourceType: 'pdf' | 'email';
  sourceFileName?: string;
  rawData?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExtractedVendorData {
  name: string;
  totalPrice: number;
  currency: string;
  description?: string;
  validUntil?: string;
  paymentTerms?: string;
  deliveryTime?: string;
  autoRenew?: boolean;
  cancellationTerms?: string;
  risks?: Risk[];
  keyTerms?: string[];
}

export interface Risk {
  id: string;
  type: 'auto_renew' | 'hidden_fee' | 'cancellation' | 'other';
  description: string;
  severity: 'low' | 'medium' | 'high';
}

// Savings
export interface Savings {
  id: string;
  dealId: string;
  baselinePrice: number;
  selectedQuoteId?: string;
  finalPrice?: number;
  savingsAmount?: number;
  savingsPercentage?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Negotiation Email
export interface NegotiationEmail {
  id: string;
  dealId: string;
  quoteId: string;
  generatedContent: string;
  status: 'draft' | 'sent';
  createdAt: Date;
  updatedAt: Date;
}

// UI State Types
export interface DealWithQuotes extends Deal {
  quotes: Quote[];
  savings?: Savings;
}

export interface QuoteComparison {
  quote1: Quote;
  quote2: Quote;
  differences: {
    priceMatch: boolean;
    priceDifference: number;
    termsDifference: string[];
    riskDifference: string[];
  };
}
