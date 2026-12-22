import { useEffect, useMemo, useState } from 'react';
import { Flame, Play, RotateCcw, Timer, Trophy } from 'lucide-react';

type Cluster = 'All' | 'Security' | 'Audit & Ops' | 'Storage & DB' | 'Networking' | 'Analytics & AI' | 'Billing';

interface Pair {
  service: string;
  job: string;
  cluster: Exclude<Cluster, 'All'>;
}

const PAIRS: Pair[] = [
  // Security
  { service: 'Amazon GuardDuty', job: 'ML threat detection across CloudTrail, VPC Flow Logs, and DNS', cluster: 'Security' },
  { service: 'Amazon Inspector', job: 'Automated CVE vulnerability scanning for EC2, Lambda, and ECR', cluster: 'Security' },
  { service: 'Amazon Macie', job: 'Discovers sensitive PII and credit card data inside S3 buckets', cluster: 'Security' },
  { service: 'Amazon Detective', job: 'Investigates the root cause of security findings using log graphs', cluster: 'Security' },
  { service: 'AWS WAF', job: 'Layer 7 HTTP firewall blocking SQL injection, XSS, and bad bots', cluster: 'Security' },
  { service: 'AWS Shield', job: 'Layer 3/4 DDoS protection (Standard free, Advanced adds 24/7 SRT)', cluster: 'Security' },
  { service: 'AWS Secrets Manager', job: 'Stores and automatically rotates database passwords and secrets', cluster: 'Security' },
  { service: 'AWS KMS', job: 'Creates and manages cryptographic keys for encryption at rest', cluster: 'Security' },
  { service: 'AWS CloudHSM', job: 'Dedicated single-tenant hardware security module for strict compliance', cluster: 'Security' },
  { service: 'AWS ACM', job: 'Provisions and auto-renews free public SSL/TLS certificates', cluster: 'Security' },
  // Audit & Ops
  { service: 'AWS CloudTrail', job: 'Records WHO called WHAT AWS API, when, and from which IP', cluster: 'Audit & Ops' },
  { service: 'Amazon CloudWatch', job: 'Collects performance metrics, alarms, dashboards, and app logs', cluster: 'Audit & Ops' },
  { service: 'AWS Config', job: 'Tracks resource configuration history and evaluates compliance drift', cluster: 'Audit & Ops' },
  { service: 'AWS Security Hub', job: 'Aggregates security findings across services into one dashboard', cluster: 'Audit & Ops' },
  { service: 'AWS Control Tower', job: 'Sets up and governs a multi-account AWS landing zone', cluster: 'Audit & Ops' },
  { service: 'AWS Artifact', job: 'Downloads AWS third-party compliance reports (SOC 2, ISO, PCI)', cluster: 'Audit & Ops' },
  { service: 'AWS Systems Manager', job: 'Automated OS patching and SSH-free Session Manager shell access', cluster: 'Audit & Ops' },
  { service: 'AWS CloudFormation', job: 'Defines AWS infrastructure as repeatable JSON or YAML code', cluster: 'Audit & Ops' },
  // Storage & DB
  { service: 'Amazon S3 Intelligent-Tiering', job: 'Auto-moves objects across access tiers with zero retrieval fees', cluster: 'Storage & DB' },
  { service: 'S3 Glacier Deep Archive', job: 'Lowest-cost 7–10 yr archival storage with 12–48 hr retrieval', cluster: 'Storage & DB' },
  { service: 'S3 Object Lock', job: 'Enforces WORM immutability so objects cannot be deleted early', cluster: 'Storage & DB' },
  { service: 'Amazon EBS', job: 'Block storage volumes attached to EC2 inside a single AZ', cluster: 'Storage & DB' },
  { service: 'Amazon EFS', job: 'Shared elastic NFS file system mounted across multi-AZ EC2s', cluster: 'Storage & DB' },
  { service: 'Amazon DynamoDB', job: 'Serverless key-value/document NoSQL at single-digit ms latency', cluster: 'Storage & DB' },
  { service: 'Amazon Redshift', job: 'Petabyte-scale OLAP data warehouse for complex SQL BI analytics', cluster: 'Storage & DB' },
  { service: 'Amazon ElastiCache', job: 'In-memory Redis/Memcached cache for sub-millisecond reads', cluster: 'Storage & DB' },
  { service: 'Amazon Neptune', job: 'Fully managed graph database for social & fraud relationships', cluster: 'Storage & DB' },
  { service: 'AWS Backup', job: 'Centralized automated backup policies across AWS storage & DBs', cluster: 'Storage & DB' },
  // Networking
  { service: 'Amazon CloudFront', job: 'Global CDN caching static/media files at Edge Locations', cluster: 'Networking' },
  { service: 'Amazon Route 53', job: 'Highly available DNS resolution and latency/failover routing', cluster: 'Networking' },
  { service: 'AWS Direct Connect', job: 'Dedicated private physical fiber link bypassing the public internet', cluster: 'Networking' },
  { service: 'AWS Transit Gateway', job: 'Hub-and-spoke cloud router interconnecting many VPCs & VPNs', cluster: 'Networking' },
  { service: 'NAT Gateway', job: 'Lets private-subnet instances reach outbound internet safely', cluster: 'Networking' },
  { service: 'ALB (Application LB)', job: 'Layer 7 HTTP/HTTPS load balancer with URL path/host routing', cluster: 'Networking' },
  { service: 'NLB (Network LB)', job: 'Layer 4 ultra-low-latency TCP/UDP load balancer with static IPs', cluster: 'Networking' },
  // Analytics & AI
  { service: 'Amazon Athena', job: 'Serverless SQL queries directly over Parquet/CSV files in S3', cluster: 'Analytics & AI' },
  { service: 'AWS Glue', job: 'Serverless ETL data preparation with a central Data Catalog', cluster: 'Analytics & AI' },
  { service: 'Amazon QuickSight', job: 'Serverless BI dashboards and interactive visual charts', cluster: 'Analytics & AI' },
  { service: 'Amazon Kinesis', job: 'Real-time streaming data ingestion and analytics', cluster: 'Analytics & AI' },
  { service: 'Amazon Bedrock', job: 'Serverless API for foundation models to build GenAI apps', cluster: 'Analytics & AI' },
  { service: 'Amazon Textract', job: 'Extracts text, forms, and tables from scanned documents', cluster: 'Analytics & AI' },
  { service: 'Amazon Transcribe', job: 'Converts recorded or live speech audio into written text', cluster: 'Analytics & AI' },
  { service: 'Amazon Polly', job: 'Converts written text into lifelike spoken audio', cluster: 'Analytics & AI' },
  { service: 'Amazon Rekognition', job: 'Analyzes images and video for labels, faces, and moderation', cluster: 'Analytics & AI' },
  // Billing
  { service: 'AWS Pricing Calculator', job: 'Estimates expected monthly cost BEFORE deploying an architecture', cluster: 'Billing' },
  { service: 'AWS Cost Explorer', job: 'Visualizes historical spend and 12-month usage forecasts', cluster: 'Billing' },
  { service: 'AWS Budgets', job: 'Sends email/SNS alerts when spend or usage hits a cap', cluster: 'Billing' },
  { service: 'AWS Cost Anomaly Detection', job: 'Uses ML to flag unexpected daily AWS spend spikes automatically', cluster: 'Billing' },
  { service: 'AWS Cost & Usage Report', job: 'Most granular hourly line-item billing export to Amazon S3', cluster: 'Billing' },
  { service: 'AWS Trusted Advisor', job: 'Inspects live account for cost, security, and quota best practices', cluster: 'Billing' },
];

const CLUSTERS: Cluster[] = [
  'All',
  'Security',
  'Audit & Ops',
  'Storage & DB',
  'Networking',
  'Analytics & AI',
  'Billing',
];

const BEST_KEY = 'cloudprep_speed_match_best_v1';
const ROUND_SECONDS = 60;

function pickRound(pool: Pair[], excludeService?: string): { target: Pair; choices: Pair[] } {
  const candidates = pool.filter((p) => p.service !== excludeService);
  const target = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
  // Prefer distractors from the SAME cluster when available to sharpen distinctions
  const sameCluster = pool.filter((p) => p.cluster === target.cluster && p.service !== target.service);
  const otherCluster = pool.filter((p) => p.cluster !== target.cluster && p.service !== target.service);
  const distractors: Pair[] = [];
  const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);
  for (const d of [...shuffle(sameCluster), ...shuffle(otherCluster)]) {
    if (distractors.length >= 3) break;
    distractors.push(d);
  }
  return { target, choices: shuffle([target, ...distractors]) };
}

export default function SpeedMatch() {
  const [cluster, setCluster] = useState<Cluster>('All');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [missed, setMissed] = useState<Pair[]>([]);
  const [flash, setFlash] = useState<{ picked: string; ok: boolean } | null>(null);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const pool = useMemo(
    () => (cluster === 'All' ? PAIRS : PAIRS.filter((p) => p.cluster === cluster)),
    [cluster],
  );

  const [round, setRound] = useState(() => pickRound(PAIRS));

  const start = () => {
    setScore(0);
    setStreak(0);
    setAnswered(0);
    setCorrect(0);
    setMissed([]);
    setFlash(null);
    setTimeLeft(ROUND_SECONDS);
    setRound(pickRound(pool));
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPhase('done');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'done' && score > best) {
      setBest(score);
      try {
        localStorage.setItem(BEST_KEY, String(score));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [phase, score, best]);

  const pick = (choice: Pair) => {
    if (phase !== 'playing' || flash) return;
    const ok = choice.service === round.target.service;
    setAnswered((n) => n + 1);
    setFlash({ picked: choice.service, ok });

    if (ok) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setCorrect((c) => c + 1);
      setScore((s) => s + 10 + Math.min(20, (nextStreak - 1) * 2));
    } else {
      setStreak(0);
      setMissed((prev) =>
        prev.some((m) => m.service === round.target.service) ? prev : [...prev, round.target],
      );
    }

    window.setTimeout(() => {
      setFlash(null);
      setRound(pickRound(pool, round.target.service));
    }, 280);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">60-second speed match</h1>
          <p className="text-sm text-secondary mt-1">
            Rapid-fire drills pairing look-alike AWS services to their one-line CLF-C02 job.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 surface-raised px-3 py-1.5 rounded-lg text-xs">
          <Trophy className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span className="text-muted">Best</span>
          <span className="font-mono-num font-bold text-primary">{best}</span>
        </div>
      </div>

      {/* Cluster selector */}
      {phase !== 'playing' && (
        <div className="flex flex-wrap gap-2">
          {CLUSTERS.map((c) => (
            <button
              key={c}
              onClick={() => setCluster(c)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
              style={{
                borderColor: cluster === c ? 'var(--accent)' : 'var(--border)',
                backgroundColor: cluster === c ? 'var(--accent-soft)' : 'var(--surface)',
                color: cluster === c ? 'var(--accent-bright)' : 'var(--text-secondary)',
              }}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {phase === 'ready' && (
        <div className="surface rounded-2xl p-8 text-center space-y-5">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ backgroundColor: 'var(--accent-soft)' }}
          >
            <Timer className="w-7 h-7" style={{ color: 'var(--accent-bright)' }} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-primary">Ready to drill {pool.length} AWS services?</h2>
            <p className="text-sm text-secondary mt-1 max-w-md mx-auto">
              You have 60 seconds. Distractors come from the same category first so you sharpen tricky pairs fast. Consecutive hits build a streak bonus.
            </p>
          </div>
          <button
            onClick={start}
            className="btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold"
          >
            <Play className="w-4 h-4" />
            Start 60s round
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="space-y-4">
          <div className="surface rounded-2xl px-5 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="inline-flex items-center gap-1.5 font-mono-num text-lg font-bold px-3 py-1 rounded-lg"
                style={{
                  backgroundColor: timeLeft <= 10 ? 'var(--gap-soft)' : 'var(--surface-raised)',
                  color: timeLeft <= 10 ? 'var(--gap)' : 'var(--text)',
                }}
              >
                <Timer className="w-4 h-4" />
                {timeLeft}s
              </div>
              <div className="text-sm">
                <span className="text-muted text-xs mr-1.5">Score</span>
                <span className="font-mono-num font-bold text-primary">{score}</span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-mono-num font-bold">
              <Flame className="w-4 h-4" style={{ color: streak > 0 ? 'var(--accent)' : 'var(--text-muted)' }} />
              <span className="text-primary">{streak}×</span>
            </div>
          </div>

          <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ring-track)' }}>
            <div
              className="h-full transition-all duration-1000 linear"
              style={{
                width: `${(timeLeft / ROUND_SECONDS) * 100}%`,
                backgroundColor: timeLeft <= 10 ? 'var(--gap)' : 'var(--accent)',
              }}
            />
          </div>

          <div className="surface rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <span className="text-xs font-medium text-muted">{round.target.cluster}</span>
              <h2 className="text-xl sm:text-2xl font-bold text-primary leading-snug mt-1">
                {round.target.job}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {round.choices.map((c) => {
                const isPicked = flash?.picked === c.service;
                const isRight = c.service === round.target.service;
                let borderColor = 'var(--border)';
                let bg = 'var(--surface-raised)';
                if (flash) {
                  if (isRight) {
                    borderColor = 'var(--pass)';
                    bg = 'var(--pass-soft)';
                  } else if (isPicked && !flash.ok) {
                    borderColor = 'var(--gap)';
                    bg = 'var(--gap-soft)';
                  }
                }
                return (
                  <button
                    key={c.service}
                    onClick={() => pick(c)}
                    className="rounded-xl p-4 text-left border font-semibold text-sm sm:text-base text-primary hover:border-line-strong transition-colors"
                    style={{ borderColor, backgroundColor: bg }}
                  >
                    {c.service}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="surface rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-primary">Time’s up</h2>
            <p className="text-sm text-secondary">
              {score === best && score > 0 ? 'New personal best!' : 'Solid reps — go again to beat your high score.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto text-center">
            <div className="surface-raised rounded-xl p-4">
              <div className="font-mono-num text-2xl font-bold text-primary">{score}</div>
              <div className="text-xs text-muted mt-0.5">Score</div>
            </div>
            <div className="surface-raised rounded-xl p-4">
              <div className="font-mono-num text-2xl font-bold text-primary">
                {correct}/{answered}
              </div>
              <div className="text-xs text-muted mt-0.5">Matched</div>
            </div>
            <div className="surface-raised rounded-xl p-4">
              <div className="font-mono-num text-2xl font-bold text-primary">
                {answered > 0 ? Math.round((correct / answered) * 100) : 0}%
              </div>
              <div className="text-xs text-muted mt-0.5">Accuracy</div>
            </div>
          </div>

          {missed.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-line">
              <h3 className="text-sm font-semibold text-primary">Review these {missed.length}</h3>
              <div className="space-y-2">
                {missed.map((m) => (
                  <div key={m.service} className="surface-raised rounded-xl p-3 text-xs sm:text-sm">
                    <span className="font-semibold text-primary">{m.service}: </span>
                    <span className="text-secondary">{m.job}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-center">
            <button
              onClick={start}
              className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              Play another 60s
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
