export interface SubedgeServiceItem {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  highlights: string[];
  category: 'Core Service' | 'Product Suite';
}

export const SUBEDGE_SERVICES: SubedgeServiceItem[] = [
  {
    id: 'healthcare-consulting',
    name: 'Healthcare Consulting',
    badge: 'HIPAA Compliant',
    tagline: 'Consulting and strategy for healthcare',
    description:
      'Strategic consulting, operational excellence, and digital health technology for modern healthcare providers. Fully HIPAA-compliant.',
    highlights: ['HIPAA-aligned frameworks', 'Digital health tech', 'Clinical & ops excellence'],
    category: 'Core Service',
  },
  {
    id: 'hire-train-deploy',
    name: 'Hire, Train & Deploy',
    badge: 'Scalable',
    tagline: 'Build a scalable talent supply chain',
    description:
      'Build a scalable, reliable, and consistent talent supply chain. We recruit, train, and deploy specialists tailored to your business needs.',
    highlights: ['Custom talent pipelines', 'Domain-trained specialists', 'Rapid team deployment'],
    category: 'Core Service',
  },
  {
    id: 'cybersecurity-governance',
    name: 'Cybersecurity & Governance',
    badge: 'SOC 2 Ready',
    tagline: 'Security, compliance, and governance',
    description:
      'Comprehensive cybersecurity services, risk management, incident response, penetration testing, and strict regulatory compliance (SOC 2, GDPR, zero-trust).',
    highlights: ['SOC 2 & GDPR compliance', 'Penetration testing', 'Zero-trust architecture'],
    category: 'Core Service',
  },
  {
    id: 'digital-marketing',
    name: 'Digital Marketing',
    badge: 'Data-Driven',
    tagline: 'SEO, ads, and analytics',
    description:
      'Data-driven SEO, paid advertising (Google & Meta Ads), social media strategies, and conversion optimization to build authority and drive revenue.',
    highlights: ['Technical SEO & CRO', 'Google & Meta paid media', 'Revenue analytics'],
    category: 'Core Service',
  },
  {
    id: 'core-tech-solutions',
    name: 'Software & Cloud Engineering',
    badge: 'Agile Sprints',
    tagline: 'Custom software, web/mobile apps & cloud',
    description:
      'End-to-end custom software development, web and mobile applications, UI/UX design, cloud infrastructure migration, and IT consulting.',
    highlights: ['Web & mobile apps', 'UI/UX & wireframing', 'Cloud migration'],
    category: 'Core Service',
  },
  {
    id: 'oasis-hrms',
    name: 'Oasis HRMS Suite',
    badge: 'Product Suite',
    tagline: 'All-in-one workforce & people app',
    description:
      'Unified human resource management suite for attendance, payroll workflows, employee lifecycle, and operations visibility.',
    highlights: ['Workforce management', 'Attendance & payroll', 'People analytics'],
    category: 'Product Suite',
  },
  {
    id: 'subedge-service-desk',
    name: 'Subedge Service Desk',
    badge: 'Live',
    tagline: 'Enterprise ITSM & ticket resolution platform',
    description:
      'Enterprise IT service management and structured ticket resolution platform for high-velocity support teams.',
    highlights: ['Enterprise ITSM', 'SLA & ticket routing', 'Incident resolution'],
    category: 'Product Suite',
  },
];

export const SUBEDGE_PROCESS = [
  { step: '01', title: 'Discovery', desc: 'Deep-dive into your goals and constraints. Honest analysis.' },
  { step: '02', title: 'Strategy', desc: 'Design architecture, define milestones, and build a roadmap.' },
  { step: '03', title: 'Execution', desc: 'Transparent, agile delivery with continuous alignment.' },
  { step: '04', title: 'Quality Assurance', desc: 'Rigorous testing, compliance checks, and benchmarks.' },
  { step: '05', title: 'Deployment', desc: 'Smooth rollout with full documentation and handover.' },
  { step: '06', title: 'Growth', desc: 'Proactive support, optimization, and scaling.' },
];

export const SUBEDGE_CONTACT = {
  website: 'https://www.subedge.com',
  corporateOffice: 'Samhita Manor, 1st Main, Pai Layout, Bengaluru, Karnataka – 560016, India',
  developmentOffice: '3rd Floor, VIP-34A, Bhubaneswar, Odisha – 751015, India',
  phone: '+91-9124008800',
  email: 'info@subedge.com',
};
