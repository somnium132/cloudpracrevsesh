import type { DomainId, DomainInfo } from '../types/study';

export const DOMAINS: DomainInfo[] = [
  {
    id: 'd1',
    code: 'D1',
    title: 'Cloud Concepts',
    shortTitle: 'Cloud Concepts',
    weight: 0.24,
    examItemsTarget: 16,
    color: '#38bdf8',
    description:
      'Benefits of the AWS Cloud, design principles, migration strategies, and cloud economics.',
    subtopics: [
      'AWS Cloud value proposition',
      'Well-Architected Framework',
      'Migration & CAF',
      'Cloud economics',
    ],
  },
  {
    id: 'd2',
    code: 'D2',
    title: 'Security and Compliance',
    shortTitle: 'Security & Compliance',
    weight: 0.3,
    examItemsTarget: 20,
    color: '#f43f5e',
    description:
      'Shared Responsibility Model, IAM, governance, encryption, and AWS security services.',
    subtopics: [
      'Shared Responsibility Model',
      'IAM & Access Management',
      'Security & Threat Services',
      'Compliance & Governance',
    ],
  },
  {
    id: 'd3',
    code: 'D3',
    title: 'Cloud Technology and Services',
    shortTitle: 'Technology & Services',
    weight: 0.34,
    examItemsTarget: 22,
    color: '#f59e0b',
    description:
      'Core compute, storage, database, networking, AI/ML, and deployment services across AWS.',
    subtopics: [
      'Compute Services',
      'Storage Services',
      'Database Services',
      'Networking & Content Delivery',
      'Management, Integration & AI',
    ],
  },
  {
    id: 'd4',
    code: 'D4',
    title: 'Billing, Pricing, and Support',
    shortTitle: 'Billing & Support',
    weight: 0.12,
    examItemsTarget: 7,
    color: '#10b981',
    description:
      'Pricing models, cost management tools, consolidated billing, and AWS Support plans.',
    subtopics: [
      'Pricing Models & Compute Options',
      'Billing & Cost Tools',
      'AWS Support Plans',
    ],
  },
];

export const DOMAIN_MAP: Record<DomainId, DomainInfo> = {
  d1: DOMAINS[0],
  d2: DOMAINS[1],
  d3: DOMAINS[2],
  d4: DOMAINS[3],
};

export const EXAM_SPECS = {
  code: 'CLF-C02',
  totalQuestions: 65,
  scoredQuestions: 50,
  unscoredQuestions: 15,
  durationMinutes: 90,
  passingScaledScore: 700,
  recommendedBookScore: 750,
  minScaledScore: 100,
  maxScaledScore: 1000,
};
