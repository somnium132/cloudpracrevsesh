import type { Lesson } from '../types/study';

export const LESSONS: Lesson[] = [
  {
    id: 'lesson-d1-pillars',
    domainId: 'd1',
    subtopic: 'Well-Architected Framework',
    readMinutes: 3,
    title: 'The 6 Well-Architected Pillars',
    summary:
      'Memorize what each pillar optimizes for — CLF-C02 scenario questions love giving a tactic (like Multi-AZ or CloudFormation) and asking which pillar it matches.',
    keyPoints: [
      'Operational Excellence: run & monitor systems, operations as code, small reversible changes, post-event learning.',
      'Security: least privilege IAM, encryption in transit & at rest, traceability (CloudTrail), automated protection.',
      'Reliability: Multi-AZ failover, automated recovery, horizontal scaling, testing recovery procedures.',
      'Performance Efficiency: serverless-first, right instance types, global CDNs, experimenting easily.',
      'Cost Optimization: pay-as-you-go, right-sizing, Spot/Savings Plans, tagging, shutting down idle resources.',
      'Sustainability: minimize energy impact via managed/serverless services, right-sizing, and greener Regions.',
    ],
    examTraps: [
      '"High Availability" and "Elasticity" are NOT official pillars — they sit inside Reliability and cloud benefits.',
      'If a prompt mentions "small, reversible, frequent deployments", pick Operational Excellence — not Performance Efficiency.',
    ],
    quickCheckIds: ['d1-03', 'd1-04', 'd1-05'],
  },
  {
    id: 'lesson-d1-7rs',
    domainId: 'd1',
    subtopic: 'Migration & CAF',
    readMinutes: 3,
    title: 'Cloud Benefits, Deployment Models & Global Footprint',
    summary:
      'Master the 6 advantages of cloud computing, the 3 cloud deployment models, AWS Global Infrastructure, and the 7 Rs of migration.',
    keyPoints: [
      '6 Cloud Advantages: (1) Trade fixed CapEx for variable OpEx, (2) Massive economies of scale, (3) Stop guessing capacity, (4) Increase speed & agility, (5) Stop spending money running data centers, (6) Go global in minutes.',
      'Deployment Models: Public/Cloud-native (100% AWS), Private/On-premises (dedicated local infrastructure), Hybrid (connecting on-premises + AWS via VPN, Direct Connect, or Outposts).',
      'Global Infrastructure: Regions (geographic areas with multiple isolated AZs, typically 3+), Availability Zones (1+ discrete data centers), Edge Locations (CloudFront/Route 53 caching), and Local Zones (single-digit ms near metros).',
      'AWS CAF organizes cloud adoption into 6 perspectives: Business, People, Governance (business) + Platform, Security, Operations (technical).',
    ],
    examTraps: [
      'Moving a database to RDS with minimal tweaks is Replatform ("lift, tinker, and shift"), NOT full Refactor.',
      'Swapping an on-prem CRM for SaaS is Repurchase ("drop and shop"); moving VMware VMs to VMware Cloud on AWS is Relocate.',
    ],
    comparison: {
      title: 'Quick Migration Matrix',
      headers: ['Strategy', 'Also Called', 'Code Change', 'Classic Exam Clue'],
      rows: [
        { feature: 'Rehost', values: ['Lift & shift', 'None', 'Tight data center lease deadline'] },
        { feature: 'Replatform', values: ['Lift, tinker, shift', 'Minor', 'Move DB to Amazon RDS without redesign'] },
        { feature: 'Refactor', values: ['Re-architect', 'Major', 'Rebuild monolith as Lambda/microservices'] },
        { feature: 'Repurchase', values: ['Drop & shop', 'Switch product', 'Replace self-hosted tool with SaaS'] },
        { feature: 'Relocate', values: ['Hypervisor lift', 'None', 'VMware to VMware Cloud on AWS'] },
        { feature: 'Retain / Retire', values: ['Keep / Sunset', 'None', 'Legacy compliance hold / Unused app'] },
      ],
    },
    quickCheckIds: ['d1-07', 'd1-08'],
  },
  {
    id: 'lesson-d2-shared',
    domainId: 'd2',
    subtopic: 'Shared Responsibility Model',
    readMinutes: 3,
    title: 'Shared Responsibility: OF vs IN the Cloud',
    summary:
      'One of the highest-frequency topics in Domain 2 (30% of the entire exam). Split ownership cleanly between AWS and the customer.',
    keyPoints: [
      'AWS owns security OF the cloud: data centers, physical guards, power/cooling, servers, storage hardware, hypervisor, and global network.',
      'Customer owns security IN the cloud: customer data, encryption choices, IAM users/MFA/roles, firewall rules (Security Groups/NACLs), and OS patches on EC2.',
      'Using higher-level managed services (RDS, Lambda, S3) shifts OS and runtime patching over to AWS.',
      'Customer data never leaves the Region you select unless you explicitly replicate it.',
    ],
    examTraps: [
      'Even on managed services like S3 or RDS, YOU still own access permissions, encryption settings, and data classification.',
      'Client-side encryption is always a customer responsibility.',
    ],
    comparison: {
      title: 'Responsibility by Service Type',
      headers: ['Layer', 'EC2 (IaaS)', 'RDS (Managed)', 'S3 / Lambda'],
      rows: [
        { feature: 'Physical Data Centers', values: ['AWS', 'AWS', 'AWS'] },
        { feature: 'Hypervisor & Host OS', values: ['AWS', 'AWS', 'AWS'] },
        { feature: 'Guest OS Patching', values: ['Customer', 'AWS', 'AWS'] },
        { feature: 'IAM, Data & Encryption', values: ['Customer', 'Customer', 'Customer'] },
      ],
    },
    quickCheckIds: ['d2-01', 'd2-02', 'd2-03'],
  },
  {
    id: 'lesson-d2-security-services',
    domainId: 'd2',
    subtopic: 'Security & Threat Services',
    readMinutes: 3,
    title: 'AWS Security Service Decoder',
    summary:
      'Most CLF-C02 Domain 2 misses happen because security service names sound similar. Anchor each one to a single verb.',
    keyPoints: [
      'GuardDuty = Detect threats (ML over CloudTrail, VPC Flow Logs, DNS).',
      'Inspector = Scan vulnerabilities (CVEs in EC2, Lambda, ECR containers).',
      'Macie = Discover sensitive data (PII / credit cards inside S3 buckets).',
      'WAF = Filter web attacks (SQL injection, XSS, Layer 7 HTTP rules).',
      'Shield = Absorb DDoS attacks (Standard is free; Advanced adds 24/7 SRT — Shield Response Team — and cost protection).',
      'CloudTrail = Audit WHO called WHAT API. AWS Config = Track resource configuration history & compliance drift.',
      'Artifact = Download AWS compliance reports (SOC 2, ISO 27001, PCI DSS) and agreements (BAA).',
      'IAM & Governance: IAM Roles issue temporary credentials (use on EC2/Lambda); IAM Identity Center manages workforce SSO; Security Hub aggregates security findings; Control Tower automates multi-account landing zones.',
      'Encryption & Keys: AWS KMS manages cryptographic keys; AWS CloudHSM provides dedicated single-tenant HSMs; ACM provisions & renews TLS/SSL certificates.',
    ],
    examTraps: [
      'Need to know WHO deleted a resource? CloudTrail — NOT CloudWatch. Need to track configuration drift over time? AWS Config.',
      'Secrets Manager rotates database passwords automatically; KMS only manages encryption keys.',
    ],
    quickCheckIds: ['d2-07', 'd2-08', 'd2-10', 'd2-11'],
  },
  {
    id: 'lesson-d3-storage-db',
    domainId: 'd3',
    subtopic: 'Storage Services',
    readMinutes: 4,
    title: 'Storage & Database Decision Guide',
    summary:
      'Domain 3 carries 34% of your score — the single heaviest domain. Pick the exact right storage or database service by matching the access pattern.',
    keyPoints: [
      'S3 Standard gives 11 nines (99.999999999%) durability across ≥3 AZs. S3 Intelligent-Tiering auto-moves objects with unpredictable access; S3 One Zone-IA saves money for reproducible data in 1 AZ; Glacier Deep Archive is cheapest for 12–48 hr retrieval.',
      'DynamoDB delivers single-digit ms serverless NoSQL (key-value/document).',
      'Aurora is AWS’s cloud-native MySQL/PostgreSQL relational engine (up to 5× MySQL / 3× PostgreSQL throughput) with 6 storage copies across 3 AZs.',
      'Redshift handles OLAP petabyte analytics and BI dashboards — never low-latency mobile carts.',
    ],
    examTraps: [
      'Don’t pick EBS when multiple EC2 instances across multiple AZs need a shared file system — that’s EFS.',
      'Instance Store is ephemeral: data is wiped if the instance stops or terminates.',
    ],
    comparison: {
      title: 'S3 vs EBS vs EFS vs Glacier',
      headers: ['Service', 'Storage Type', 'Best Used For', 'Scope'],
      rows: [
        { feature: 'Amazon S3', values: ['Object', 'Images, backups, static sites, lakes', 'Regional (≥3 AZ)'] },
        { feature: 'Amazon EBS', values: ['Block', 'EC2 boot drives, single-instance DBs', 'Single AZ'] },
        { feature: 'Amazon EFS', values: ['File (NFS)', 'Shared Linux drives across EC2s', 'Multi-AZ'] },
        { feature: 'S3 Glacier Deep', values: ['Archival Object', '7–10 yr compliance archives', 'Regional (12–48h)'] },
      ],
    },
    quickCheckIds: ['d3-04', 'd3-05', 'd3-07', 'd3-08'],
  },
  {
    id: 'lesson-d3-network-compute',
    domainId: 'd3',
    subtopic: 'Networking & Content Delivery',
    readMinutes: 3,
    title: 'Compute, VPC & Edge Networking',
    summary:
      'Pair serverless vs server compute options and separate DNS, CDN, Direct Connect, Security Groups, and NACLs cleanly.',
    keyPoints: [
      'EC2 = full OS control; Elastic Beanstalk = PaaS web app deployment; Fargate = serverless containers (ECS/EKS); Lambda = event-driven serverless functions.',
      'ELB distributes traffic across healthy targets; EC2 Auto Scaling adds/removes capacity automatically on demand.',
      'VPC Networking: Internet Gateway gives public subnets internet access; NAT Gateway lets private-subnet instances reach outbound internet safely without inbound exposure.',
      'CloudFront caches content at Edge Locations; Route 53 handles DNS name resolution & routing.',
      'Direct Connect = dedicated private fiber bypassing the public internet. Site-to-Site VPN = encrypted tunnel over the public internet.',
      'SQS decouples queues (point-to-point); SNS broadcasts pub/sub notifications (fan-out); EventBridge routes event buses; Step Functions orchestrates workflows.',
    ],
    examTraps: [
      'Security Groups are STATEFUL, instance-level, Allow-only. NACLs are STATELESS, subnet-level, Allow + Deny.',
      'Confusing Direct Connect with VPN: only Direct Connect uses a dedicated private physical fiber link bypassing the public internet; Site-to-Site VPN still rides over the public internet (encrypted).',
    ],
    quickCheckIds: ['d3-01', 'd3-10', 'd3-11', 'd3-13'],
  },
  {
    id: 'lesson-d3-analytics-ai-ops',
    domainId: 'd3',
    subtopic: 'Management, Integration & AI',
    readMinutes: 3,
    title: 'Analytics, AI/ML, Migration & Operations Tools',
    summary:
      'CLF-C02 frequently asks you to match an analytics, generative AI, migration, or monitoring scenario to the exact managed AWS service.',
    keyPoints: [
      'Observability & Ops: Amazon CloudWatch monitors metrics, alarms & logs; AWS Systems Manager patches fleets & stores config (Session Manager gives shell access without SSH ports); AWS Health Dashboard alerts on service/account events.',
      'Analytics: Amazon Athena runs serverless SQL directly against S3; AWS Glue handles serverless ETL; Amazon QuickSight builds serverless BI dashboards; Amazon Kinesis processes real-time streaming data.',
      'AI & ML: Amazon Bedrock (serverless GenAI foundation models), Amazon SageMaker (build/train/deploy custom ML models), Rekognition (vision), Textract (OCR forms/tables), Comprehend (NLP), Transcribe (speech→text), Polly (text→speech), Lex (chatbots).',
      'Migration & DevOps: AWS DMS migrates databases with minimal downtime; AWS Snowball/Snowcone ship offline bulk data; AWS CodePipeline automates CI/CD; AWS Amplify & Cognito power web/mobile apps & user auth.',
    ],
    examTraps: [
      'Need serverless SQL on files sitting in S3? Pick Amazon Athena — NOT Redshift (which requires loading data into a warehouse).',
      'Amazon CloudWatch = operational metrics/alarms/logs. AWS CloudTrail = API security audit trail.',
    ],
    quickCheckIds: ['d3-14', 'd3-16', 'd3-20', 'd3-21'],
  },
  {
    id: 'lesson-d4-pricing',
    domainId: 'd4',
    subtopic: 'Pricing Models & Compute Options',
    readMinutes: 3,
    title: 'AWS Pricing & Cost Tool Trio',
    summary:
      'Domain 4 is only 12% of the exam, so memorizing these clean distinctions gives you fast, reliable points.',
    keyPoints: [
      'On-Demand: zero commitment, flexible short-term or unpredictable workloads.',
      'Reserved Instances (RIs): 1- or 3-year commitment to specific instance attributes (up to ~72% off; All / Partial / No Upfront) for steady-state EC2, RDS, ElastiCache, or Redshift.',
      'Savings Plans: 1- or 3-year $/hr spend commitment — Compute covers EC2, Fargate, and Lambda; EC2 Instance locks to one family & Region.',
      'Spot Instances: up to 90% discount, interruptible batch/stateless jobs (2-minute reclaim notice).',
      'Dedicated Hosts / Dedicated Instances: single-tenant physical hardware — use Dedicated Hosts when strict BYOL licensing or socket/core visibility is required.',
      'Consolidated Billing in AWS Organizations combines usage across accounts for volume tier discounts and shared RI/Savings Plan discounts.',
      'Free Tier & Marketplace: AWS Free Tier spans Always Free limits, 12-month / sign-up exploration credits, and short-term trials; AWS Marketplace is a curated catalog for third-party software billed through your AWS invoice.',
      'Data Transfer & CUR: Inbound data transfer to AWS is generally free (outbound internet egress is charged); AWS Cost and Usage Report (CUR) delivers the most granular billing dataset to S3.',
    ],
    comparison: {
      title: 'The Cost Tool Trio',
      headers: ['Tool', 'When You Use It', 'Key Job'],
      rows: [
        { feature: 'AWS Pricing Calculator', values: ['Before deploying', 'Estimate expected monthly cost of an architecture'] },
        { feature: 'AWS Cost Explorer', values: ['After deploying', 'Visualize past spend/usage & forecast upcoming months'] },
        { feature: 'AWS Budgets', values: ['Ongoing guardrails', 'Send email/SNS alerts when spend or usage hits a cap'] },
      ],
    },
    examTraps: [
      'Picking Cost Explorer for threshold alerts — Cost Explorer only charts and forecasts; use AWS Budgets to trigger email/SNS notifications.',
      'Picking Pricing Calculator to monitor live monthly bills — it only estimates hypothetical workloads before you launch.',
      'Confusing EC2 Instance Savings Plans (locked to one family & Region) with Compute Savings Plans (flexible across EC2, Fargate, and Lambda) — and remember RIs still matter for non-compute services like RDS and ElastiCache.',
    ],
    quickCheckIds: ['d4-01', 'd4-02', 'd4-03', 'd4-04'],
  },
  {
    id: 'lesson-d4-support',
    domainId: 'd4',
    subtopic: 'AWS Support Plans',
    readMinutes: 2,
    title: 'AWS Support Plans Compared',
    summary:
      'CLF-C02 questions typically ask for the LOWEST-COST support plan meeting an SLA or access need. Know the classic exam tiers plus AWS’s newer Business Support+ / Unified Operations lineup.',
    keyPoints: [
      'Basic ($0): 24×7 billing/account help + core security & service quota Trusted Advisor checks (manual refresh; no tech support cases).',
      'Developer: Business-hours email tech access, <12-hr system-impaired SLA (<24-hr general guidance), core security & service quota Trusted Advisor checks.',
      'Business (most tested!): 24×7 phone/chat/email Cloud Support Engineers, <1-hr production-down SLA, FULL Trusted Advisor checks + Support API.',
      'Enterprise On-Ramp: Pooled TAMs + <30-min business-critical SLA + full Trusted Advisor.',
      'Enterprise: Designated Technical Account Manager (TAM) + <15-min business-critical SLA + Infrastructure Event Management (IEM).',
      '2026 AWS Update Note: Outside legacy/GovCloud accounts, AWS introduced Business Support+ (<30-min critical SLA) and Unified Operations (<5-min critical SLA) while phasing out Developer/classic Business/Enterprise On-Ramp starting Jan 2027.',
    ],
    examTraps: [
      'Whenever a CLF-C02 prompt asks for the "lowest tier with 24×7 engineers and full Trusted Advisor checks", answer Business (or Business Support+) — NOT Enterprise.',
      'If it asks for a "designated TAM" or "15-minute business-critical response", answer Enterprise.',
    ],
    comparison: {
      title: 'Support Plan Cheat Table (CLF-C02 Core Tiers)',
      headers: ['Plan', '24×7 Tech Access', 'Trusted Advisor', 'Fastest SLA', 'TAM'],
      rows: [
        { feature: 'Basic', values: ['No', 'Core security & quotas', 'None', 'None'] },
        { feature: 'Developer', values: ['No (biz hrs email)', 'Core security & quotas', '<12 hrs (impaired)', 'None'] },
        { feature: 'Business', values: ['Yes (phone/chat)', 'Full suite + API', '<1 hr (prod down)', 'None'] },
        { feature: 'Enterprise On-Ramp', values: ['Yes (phone/chat)', 'Full suite + API', '<30 min (critical)', 'Pooled'] },
        { feature: 'Enterprise', values: ['Yes (priority)', 'Full suite + API', '<15 min (critical)', 'Designated'] },
      ],
    },
    quickCheckIds: ['d4-06', 'd4-07'],
  },
];
