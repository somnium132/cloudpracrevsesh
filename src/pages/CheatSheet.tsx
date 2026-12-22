import { Printer } from 'lucide-react';

interface MatrixProps {
  id: string;
  title: string;
  subtitle: string;
  headers: string[];
  rows: string[][];
}

function CheatTable({ id, title, subtitle, headers, rows }: MatrixProps) {
  return (
    <section id={id} className="surface rounded-2xl p-5 sm:p-6 space-y-3 scroll-mt-6 break-inside-avoid">
      <div>
        <h2 className="text-base font-bold text-primary">{title}</h2>
        <p className="text-xs text-muted mt-0.5">{subtitle}</p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead style={{ backgroundColor: 'var(--surface-raised)' }}>
            <tr>
              {headers.map((h) => (
                <th key={h} className="px-3.5 py-2.5 font-semibold text-primary whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-line">
                {row.map((cell, idx) => (
                  <td
                    key={idx}
                    className={`px-3.5 py-2.5 ${
                      idx === 0 ? 'font-semibold text-primary whitespace-nowrap' : 'text-secondary'
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const DECODERS: Array<{ group: string; items: Array<[string, string]> }> = [
  {
    group: 'Security & Threat Detection',
    items: [
      ['GuardDuty', 'ML threat detection across CloudTrail, VPC Flow Logs, and DNS'],
      ['Inspector', 'Automated CVE & network vulnerability scanning (EC2, Lambda, ECR)'],
      ['Macie', 'Discovers sensitive PII / credit card data inside Amazon S3'],
      ['Detective', 'Investigates root cause of security findings across logs'],
      ['WAF', 'Layer 7 HTTP firewall blocking SQL injection, XSS, and bad bots'],
      ['Shield', 'Layer 3/4 DDoS protection (Standard free; Advanced adds 24/7 SRT)'],
    ],
  },
  {
    group: 'Auditing, Logs & Governance',
    items: [
      ['CloudTrail', 'WHO called WHAT AWS API, when, and from which IP'],
      ['CloudWatch', 'Operational metrics, alarms, dashboards, and application logs'],
      ['AWS Config', 'Resource configuration history & compliance drift rules'],
      ['Security Hub', 'Aggregates findings from GuardDuty, Inspector, Macie & Config'],
      ['Control Tower', 'Sets up & governs a multi-account AWS landing zone'],
      ['AWS Artifact', 'Download AWS third-party compliance reports (SOC 2, ISO, PCI)'],
    ],
  },
  {
    group: 'Integration & Messaging',
    items: [
      ['Amazon SQS', 'Pull-based message queue decoupling producers & consumers'],
      ['Amazon SNS', 'Push-based pub/sub fan-out to many subscribers at once'],
      ['EventBridge', 'Serverless event bus & cron rules across AWS & SaaS apps'],
      ['Step Functions', 'Visual state machine orchestrating multi-step workflows'],
    ],
  },
  {
    group: 'Billing & Cost Control',
    items: [
      ['Pricing Calculator', 'Estimate monthly cost BEFORE launching an architecture'],
      ['Cost Explorer', 'Visualize historical spend & 12-month forecasts'],
      ['AWS Budgets', 'Send email/SNS alerts when spend/usage crosses a cap'],
      ['Cost & Usage Report', 'Most granular hourly line-item dataset exported to S3'],
    ],
  },
];

const NICHE_SERVICES: Array<[string, string]> = [
  ['Amazon Kinesis', 'Real-time streaming data ingestion and analytics'],
  ['AWS Backup', 'Centralized, automated backup policies across EBS, RDS, DynamoDB & EFS'],
  ['Amazon OpenSearch', 'Search, log analytics, and real-time operational monitoring'],
  ['Amazon EMR', 'Managed big-data processing (Apache Spark, Hadoop, Hive)'],
  ['WorkSpaces / AppStream', 'Managed virtual cloud desktops / streaming desktop apps to browsers'],
  ['Amazon Connect', 'Omnichannel cloud contact center'],
  ['Amazon SES', 'High-volume transactional and marketing email sending'],
  ['AWS Transfer Family', 'Managed SFTP, FTPS, and FTP endpoints directly into S3/EFS'],
  ['AWS IoT Core', 'Connects billions of IoT devices securely via MQTT/HTTPS'],
  ['AWS Wavelength', 'Embeds AWS compute inside 5G carrier networks for ultra-low mobile latency'],
];

export default function CheatSheet() {
  const sections = [
    { id: 'decoders', label: 'Decoders' },
    { id: 's3', label: 'S3 Tiers' },
    { id: 'databases', label: 'Databases' },
    { id: 'pricing', label: 'EC2 Pricing' },
    { id: 'network', label: 'VPC & Routing' },
    { id: 'niche', label: 'Quick-Hit Services' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Night-before cheat sheet</h1>
          <p className="text-sm text-secondary mt-1">
            High-yield CLF-C02 decoders, storage tiers, database picks, and pricing tables on one page.
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="print:hidden inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-line text-primary hover:border-[var(--accent)]"
        >
          <Printer className="w-4 h-4" />
          Print / Save PDF
        </button>
      </div>

      {/* Quick jump pills */}
      <div className="print:hidden flex flex-wrap gap-2">
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="text-xs font-medium px-3 py-1.5 rounded-lg border border-line surface text-secondary hover:text-primary"
          >
            {s.label}
          </a>
        ))}
      </div>

      {/* One-line decoders */}
      <section id="decoders" className="grid grid-cols-1 md:grid-cols-2 gap-4 scroll-mt-6">
        {DECODERS.map((block) => (
          <div key={block.group} className="surface rounded-2xl p-5 space-y-3 break-inside-avoid">
            <h2 className="text-sm font-bold text-primary">{block.group}</h2>
            <dl className="space-y-2 text-xs sm:text-sm">
              {block.items.map(([name, desc]) => (
                <div key={name} className="flex flex-col sm:flex-row sm:gap-2">
                  <dt className="font-semibold text-primary shrink-0 sm:w-36">{name}</dt>
                  <dd className="text-secondary leading-snug">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>

      <CheatTable
        id="s3"
        title="Amazon S3 Storage Classes & Data Protection"
        subtitle="Plus key features: S3 Versioning (recover deleted/overwritten objects), Lifecycle Rules (auto-transition/expire), and Object Lock (WORM)."
        headers={['Storage Class', 'Access Pattern', 'Resilience', 'Retrieval Speed', 'Key Exam Clue']}
        rows={[
          ['S3 Standard', 'Frequent', '≥3 AZs (11 nines)', 'Milliseconds', 'Default for active websites, apps & analytics'],
          ['S3 Intelligent-Tiering', 'Unknown / changing', '≥3 AZs', 'Milliseconds', 'Auto-moves tiers with zero retrieval fees'],
          ['S3 Standard-IA', 'Infrequent', '≥3 AZs', 'Milliseconds', 'Lower storage cost, per-GB retrieval fee'],
          ['S3 One Zone-IA', 'Infrequent (reproducible)', '1 AZ only', 'Milliseconds', '~20% cheaper; thumbnails or secondary copies'],
          ['Glacier Instant', 'Archive (quarterly)', '≥3 AZs', 'Milliseconds', 'Medical images / news archives needing instant read'],
          ['Glacier Flexible', 'Archive (1–2× / yr)', '≥3 AZs', 'Minutes to hours', 'Free bulk retrieval options; backups'],
          ['Glacier Deep Archive', 'Long-term compliance', '≥3 AZs', '12–48 hours', 'Lowest storage cost; 7–10 yr regulatory retention'],
        ]}
      />

      <CheatTable
        id="databases"
        title="AWS Database & Analytics Picker"
        subtitle="Match the data model and query pattern directly to the right managed service."
        headers={['Service', 'Engine / Type', 'Best Used For', 'Classic Exam Clue']}
        rows={[
          ['Amazon RDS', 'Managed SQL (OLTP)', 'Structured relational tables (MySQL, Postgres, Oracle, SQL Server)', 'Shift OS/DB patching to AWS'],
          ['Amazon Aurora', 'Cloud-native SQL', 'High-throughput MySQL/Postgres', 'Up to 5× MySQL speed, 6 copies across 3 AZs'],
          ['Amazon DynamoDB', 'Serverless NoSQL', 'Key-value / document at massive scale', 'Consistent single-digit ms latency (leaderboards, carts)'],
          ['Amazon ElastiCache', 'In-memory (Redis/Memcached)', 'Session state & hot read caching', 'Sub-millisecond reads off RDS'],
          ['Amazon Redshift', 'OLAP Data Warehouse', 'Petabyte-scale BI & complex SQL joins', 'Historical sales analytics'],
          ['Amazon Athena', 'Serverless SQL on S3', 'Ad-hoc SQL on Parquet/CSV in S3', 'Pay per TB scanned, no warehouse cluster'],
          ['Amazon Neptune', 'Graph Database', 'Social graphs & fraud rings', 'Highly connected relationships'],
          ['Amazon DocumentDB', 'Document Database', 'MongoDB-compatible JSON workloads', 'Store/query JSON documents'],
        ]}
      />

      <CheatTable
        id="pricing"
        title="EC2 Purchasing Options Compared"
        subtitle="CLF-C02 tests picking the cheapest option that still satisfies interruption tolerance and flexibility."
        headers={['Option', 'Commitment', 'Typical Savings', 'Best For']}
        rows={[
          ['On-Demand', 'None (pay by sec/hr)', 'Baseline', 'Spiky, short-term, or unpredictable workloads'],
          ['Spot Instances', 'None (2-min reclaim)', 'Up to 90% off', 'Stateless batch jobs, CI workers, fault-tolerant render'],
          ['Compute Savings Plans', '1 or 3 yr ($/hr)', 'Up to 66% off', 'Flexible across EC2 families, Regions, Fargate & Lambda'],
          ['EC2 Instance Savings Plans', '1 or 3 yr ($/hr)', 'Up to 72% off', 'Steady-state single EC2 family in one Region'],
          ['Standard Reserved', '1 or 3 yr', 'Up to 72% off', 'Steady-state EC2, RDS, ElastiCache, or Redshift'],
          ['Convertible Reserved', '1 or 3 yr', 'Up to 66% off', 'Steady workloads where instance family/OS may change'],
          ['Dedicated Hosts', 'On-Demand or 1/3 yr', 'Per physical server', 'Strict BYOL (socket/core) licensing or compliance'],
        ]}
      />

      <CheatTable
        id="network"
        title="VPC, Load Balancing & Route 53"
        subtitle="Separate stateful vs stateless firewalls, public vs private internet gateways, and DNS policies."
        headers={['Pair / Topic', 'Option A', 'Option B']}
        rows={[
          ['VPC Firewalls', 'Security Groups: Stateful, instance-level, Allow-only', 'NACLs: Stateless, subnet-level, Allow + Deny rules'],
          ['Internet Access', 'Internet Gateway: Two-way internet for public subnets', 'NAT Gateway: Outbound-only internet for private subnets'],
          ['Load Balancers', 'ALB: Layer 7 HTTP/HTTPS path & host routing', 'NLB: Layer 4 ultra-low-latency TCP/UDP & static IP'],
          ['VPC Connectivity', 'VPC Peering: 1-to-1 private link (non-transitive)', 'Transit Gateway: Hub-and-spoke router for many VPCs'],
          ['Hybrid Link', 'Direct Connect: Dedicated private fiber (no internet)', 'Site-to-Site VPN: Encrypted tunnel over public internet'],
          ['Route 53 Policies', 'Weighted / Latency / Geolocation / Failover', 'Alias records route apex domains free to AWS resources'],
        ]}
      />

      <section id="niche" className="surface rounded-2xl p-5 sm:p-6 space-y-3 scroll-mt-6 break-inside-avoid">
        <div>
          <h2 className="text-base font-bold text-primary">Quick-hit CLF-C02 services</h2>
          <p className="text-xs text-muted mt-0.5">Frequently tested as single-sentence scenario matches.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs sm:text-sm">
          {NICHE_SERVICES.map(([name, desc]) => (
            <div key={name} className="border-b border-line pb-2 last:border-0">
              <span className="font-semibold text-primary">{name}: </span>
              <span className="text-secondary">{desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
