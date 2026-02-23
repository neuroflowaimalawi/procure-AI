import {
  User,
  Workspace,
  Deal,
  Quote,
  ExtractedVendorData,
  Savings,
  DealWithQuotes,
} from './types';

// Mock User
export const mockUser: User = {
  id: 'user_123',
  email: 'john@company.com',
  name: 'John Anderson',
  avatar: '👨‍💼',
  createdAt: new Date('2024-01-15'),
};

// Mock Workspaces
export const mockWorkspaces: Workspace[] = [
  {
    id: 'workspace_1',
    name: 'Main Operations',
    description: 'Primary procurement workspace',
    userId: mockUser.id,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-02-17'),
  },
  {
    id: 'workspace_2',
    name: 'IT Infrastructure',
    description: 'Technology procurement',
    userId: mockUser.id,
    createdAt: new Date('2024-02-01'),
    updatedAt: new Date('2024-02-10'),
  },
];

// Mock Extracted Vendor Data
const vendorData: Record<string, ExtractedVendorData> = {
  vendor_aws: {
    name: 'Amazon Web Services',
    totalPrice: 15000,
    currency: 'USD',
    description: 'Cloud infrastructure services - Annual contract',
    validUntil: '2025-12-31',
    paymentTerms: 'Net 30',
    deliveryTime: 'Immediate upon contract',
    autoRenew: true,
    cancellationTerms: '30 days notice required',
    keyTerms: ['SLA 99.9%', 'Dedicated support', 'Quarterly reviews'],
    risks: [
      {
        id: 'risk_1',
        type: 'auto_renew',
        description: 'Auto-renewal enabled. Requires manual cancellation.',
        severity: 'high',
      },
      {
        id: 'risk_2',
        type: 'cancellation',
        description: '30-day notice period may impact budget cycle',
        severity: 'medium',
      },
    ],
  },
  vendor_ibm: {
    name: 'IBM Enterprise Services',
    totalPrice: 18500,
    currency: 'USD',
    description: 'Enterprise cloud and managed services',
    validUntil: '2025-12-31',
    paymentTerms: 'Net 45',
    deliveryTime: '1-2 weeks setup',
    autoRenew: false,
    cancellationTerms: '60 days notice',
    keyTerms: ['SLA 99.95%', '24/7 Support', 'Custom architecture'],
    risks: [
      {
        id: 'risk_3',
        type: 'hidden_fee',
        description: 'Extra charges for data transfer over 10TB/month',
        severity: 'medium',
      },
      {
        id: 'risk_4',
        type: 'other',
        description: 'Vendor lock-in with proprietary tools',
        severity: 'high',
      },
    ],
  },
  vendor_azure: {
    name: 'Microsoft Azure',
    totalPrice: 14200,
    currency: 'USD',
    description: 'Azure cloud platform services - Annual commitment',
    validUntil: '2025-12-31',
    paymentTerms: 'Net 15',
    deliveryTime: 'Immediate',
    autoRenew: true,
    cancellationTerms: 'Early termination fee applies',
    keyTerms: ['SLA 99.95%', 'Free support tier', 'Hybrid capable'],
    risks: [
      {
        id: 'risk_5',
        type: 'auto_renew',
        description: 'Auto-renewal with commitment discount',
        severity: 'medium',
      },
      {
        id: 'risk_6',
        type: 'cancellation',
        description: 'Early termination fee of 20% remaining balance',
        severity: 'high',
      },
    ],
  },
  vendor_gcp: {
    name: 'Google Cloud Platform',
    totalPrice: 12800,
    currency: 'USD',
    description: 'GCP services - Pay-as-you-go flexible',
    validUntil: '2025-12-31',
    paymentTerms: 'Net 30 (automatic billing)',
    deliveryTime: 'Immediate',
    autoRenew: false,
    cancellationTerms: 'Cancel anytime, no penalties',
    keyTerms: ['SLA 99.95%', 'Flexible pricing', 'No commitment required'],
    risks: [],
  },
};

// Mock Quotes
export const mockQuotes: Record<string, Quote[]> = {
  deal_1: [
    {
      id: 'quote_1',
      dealId: 'deal_1',
      vendor: vendorData.vendor_aws,
      sourceType: 'email',
      sourceFileName: 'AWS_Quote_2024.pdf',
      createdAt: new Date('2024-02-10'),
      updatedAt: new Date('2024-02-10'),
    },
    {
      id: 'quote_2',
      dealId: 'deal_1',
      vendor: vendorData.vendor_ibm,
      sourceType: 'pdf',
      sourceFileName: 'IBM_Enterprise_Quote.pdf',
      createdAt: new Date('2024-02-12'),
      updatedAt: new Date('2024-02-12'),
    },
    {
      id: 'quote_3',
      dealId: 'deal_1',
      vendor: vendorData.vendor_azure,
      sourceType: 'email',
      sourceFileName: 'Azure_Pricing.pdf',
      createdAt: new Date('2024-02-14'),
      updatedAt: new Date('2024-02-14'),
    },
    {
      id: 'quote_4',
      dealId: 'deal_1',
      vendor: vendorData.vendor_gcp,
      sourceType: 'pdf',
      sourceFileName: 'GCP_Proposal.pdf',
      createdAt: new Date('2024-02-15'),
      updatedAt: new Date('2024-02-15'),
    },
  ],
  deal_2: [
    {
      id: 'quote_5',
      dealId: 'deal_2',
      vendor: {
        name: 'Salesforce',
        totalPrice: 24000,
        currency: 'USD',
        description: 'Salesforce CRM platform - Enterprise edition',
        validUntil: '2025-12-31',
        paymentTerms: 'Net 30',
        deliveryTime: '2 weeks onboarding',
        autoRenew: true,
        cancellationTerms: '30 days notice',
        keyTerms: ['24/7 Support', 'Custom workflows', 'API access'],
        risks: [
          {
            id: 'risk_7',
            type: 'auto_renew',
            description: 'Auto-renewal at current rates',
            severity: 'medium',
          },
        ],
      },
      sourceType: 'email',
      sourceFileName: 'Salesforce_Enterprise.pdf',
      createdAt: new Date('2024-02-11'),
      updatedAt: new Date('2024-02-11'),
    },
    {
      id: 'quote_6',
      dealId: 'deal_2',
      vendor: {
        name: 'HubSpot',
        totalPrice: 18000,
        currency: 'USD',
        description: 'HubSpot CRM platform - Professional plan',
        validUntil: '2025-12-31',
        paymentTerms: 'Net 15',
        deliveryTime: '1 week setup',
        autoRenew: false,
        cancellationTerms: '30 days notice',
        keyTerms: ['Marketing automation', 'Native reporting', 'API included'],
        risks: [],
      },
      sourceType: 'pdf',
      sourceFileName: 'HubSpot_Professional.pdf',
      createdAt: new Date('2024-02-13'),
      updatedAt: new Date('2024-02-13'),
    },
  ],
  deal_3: [
    {
      id: 'quote_7',
      dealId: 'deal_3',
      vendor: {
        name: 'DocuSign',
        totalPrice: 8500,
        currency: 'USD',
        description: 'DocuSign e-signature platform - Business plan',
        validUntil: '2025-12-31',
        paymentTerms: 'Monthly subscription',
        deliveryTime: 'Immediate',
        autoRenew: true,
        cancellationTerms: 'Cancel anytime',
        keyTerms: ['Unlimited envelopes', 'API access', 'Advanced security'],
        risks: [
          {
            id: 'risk_8',
            type: 'auto_renew',
            description: 'Monthly auto-renewal',
            severity: 'low',
          },
        ],
      },
      sourceType: 'email',
      sourceFileName: 'DocuSign_Quote.pdf',
      createdAt: new Date('2024-02-14'),
      updatedAt: new Date('2024-02-14'),
    },
  ],
};

// Mock Deals
export const mockDeals: Deal[] = [
  {
    id: 'deal_1',
    workspaceId: mockWorkspaces[0].id,
    name: 'Cloud Infrastructure 2024',
    description: 'Annual cloud services procurement for company infrastructure',
    targetSavings: 3000,
    status: 'active',
    createdAt: new Date('2024-02-08'),
    updatedAt: new Date('2024-02-15'),
  },
  {
    id: 'deal_2',
    workspaceId: mockWorkspaces[0].id,
    name: 'CRM Platform Upgrade',
    description: 'Enterprise CRM solution evaluation and procurement',
    targetSavings: 6000,
    status: 'active',
    createdAt: new Date('2024-02-09'),
    updatedAt: new Date('2024-02-14'),
  },
  {
    id: 'deal_3',
    workspaceId: mockWorkspaces[1].id,
    name: 'Digital Signature Software',
    description: 'E-signature and document management solution',
    targetSavings: 1500,
    status: 'active',
    createdAt: new Date('2024-02-13'),
    updatedAt: new Date('2024-02-14'),
  },
];

// Mock Savings
export const mockSavings: Record<string, Savings> = {
  deal_1: {
    id: 'savings_1',
    dealId: 'deal_1',
    baselinePrice: 18000,
    selectedQuoteId: 'quote_4',
    finalPrice: 12800,
    savingsAmount: 5200,
    savingsPercentage: 28.89,
    notes: 'Selected GCP for better pricing and flexible terms',
    createdAt: new Date('2024-02-15'),
    updatedAt: new Date('2024-02-15'),
  },
  deal_2: {
    id: 'savings_2',
    dealId: 'deal_2',
    baselinePrice: 24000,
    selectedQuoteId: 'quote_6',
    finalPrice: 18000,
    savingsAmount: 6000,
    savingsPercentage: 25,
    notes: 'HubSpot offers better value with lower implementation costs',
    createdAt: new Date('2024-02-14'),
    updatedAt: new Date('2024-02-14'),
  },
  deal_3: {
    id: 'savings_3',
    dealId: 'deal_3',
    baselinePrice: 9000,
    selectedQuoteId: null,
    finalPrice: undefined,
    savingsAmount: undefined,
    savingsPercentage: undefined,
    notes: 'Still evaluating options',
    createdAt: new Date('2024-02-14'),
    updatedAt: new Date('2024-02-14'),
  },
};

// Helper functions to get data
export function getDeal(dealId: string): Deal | undefined {
  return mockDeals.find((d) => d.id === dealId);
}

export function getDealWithQuotes(dealId: string): DealWithQuotes | undefined {
  const deal = getDeal(dealId);
  if (!deal) return undefined;

  return {
    ...deal,
    quotes: mockQuotes[dealId] || [],
    savings: mockSavings[dealId],
  };
}

export function getWorkspaceDealsSummary(workspaceId: string) {
  const deals = mockDeals.filter((d) => d.workspaceId === workspaceId);
  const totalSavings = Object.values(mockSavings).reduce(
    (sum, s) => sum + (s.savingsAmount || 0),
    0
  );
  const activeDealCount = deals.filter((d) => d.status === 'active').length;

  return {
    totalDeals: deals.length,
    activeDealCount,
    completedCount: deals.filter((d) => d.status === 'completed').length,
    totalSavings,
    deals,
  };
}

export function getQuotesByDeal(dealId: string): Quote[] {
  return mockQuotes[dealId] || [];
}

export function getSavingsByDeal(dealId: string): Savings | undefined {
  return mockSavings[dealId];
}
