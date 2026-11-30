export const overviewDocuments = [
  { href: '/', label: 'Overview', file: 'overview.md', icon: 'article' },
  { href: '/work', label: 'Work', file: 'work/', icon: 'briefcase' },
  { href: '/experience', label: 'Experience', file: 'experience.md', icon: 'article' },
  { href: '/writing', label: 'Writing', file: 'writing.md', icon: 'article' },
  { href: '/lab', label: 'Lab', file: 'lab/', icon: 'experiment' },
  { href: '/about', label: 'About', file: 'about.md', icon: 'article' }
] as const;

export const labAccess = {
  '/lab/commerce-release': 'Public sandbox · optional live analysis',
  '/lab/context-graph': 'Public graph · assistant requires approval',
  '/lab/context-graph/entity': 'Public entity record · entity query required',
  '/lab/neural-test-signal-classifier': 'Public simulation',
  '/lab/quality-digital-twin': 'Public simulation · optional AI depends on configuration',
  '/lab/user-story-analyzer': 'Execution requires approval'
} as const;

export const systemRoutes = ['/login', '/settings', '/auth/callback', '/404.html'] as const;
export const featuredProjectIds = ['user-story-evaluator', 'enterprise-knowledge-base', 'commerce-release'] as const;

export const projectEvidence: Record<string, { question: string; contribution: string; verification: string }> = {
  'user-story-evaluator': {
    question: 'Is this requirement ready to build?',
    contribution: 'Designed a structured requirements review that flags gaps and turns vague acceptance criteria into testable examples.',
    verification: 'Inspect the deterministic INVEST scoring and suggested rewrite in the public case study. The interactive review requires approved Lab access.'
  },
  'enterprise-knowledge-base': {
    question: 'Can an AI answer show where its evidence came from?',
    contribution: 'Built a knowledge-base proof of concept and proposed a multi-source architecture with a maintained wiki and graph-guided retrieval.',
    verification: 'Inspect the proposed retrieval flow and the checks for relevance, grounding, and source authority.'
  },
  'commerce-release': {
    question: 'Can a partial payment slip through checkout?',
    contribution: 'Built a fictional commerce sandbox for tracing a checkout change from its requirement to a release decision.',
    verification: 'Reproduce the failing check, inspect the evidence, and verify the fix in the public sandbox.'
  },
  'context-graph': {
    question: 'What changes when you can see what depends on what?',
    contribution: 'Built a graph workspace for following delivery artifacts, dependencies, and supporting evidence.',
    verification: 'Open a linked entity and trace its relationships in the public example graph.'
  },
  'quality-digital-twin': {
    question: 'Which evidence changes a release decision?',
    contribution: 'Modeled the relationships among requirements, tests, services, and delivery evidence in a fictional system.',
    verification: 'Run a reproducible scenario, change an assumption, and compare the resulting evidence.'
  },
  'neural-test-signal-classifier': {
    question: 'Is this failure a regression, flaky test, or infrastructure issue?',
    contribution: 'Built an illustrative scoring tool for comparing plausible explanations for a failed test.',
    verification: 'Change the sample signals and inspect how the scoring rules change the result.'
  },
  'ai-document-generator': {
    question: 'How do you turn selected source files into reviewable docs?',
    contribution: 'Built a VS Code extension that turns selected context into structured Markdown with configurable prompts and templates.',
    verification: 'Inspect the public repository for the extension, configuration, and usage instructions.'
  }
};

export function projectPriority(id: string) {
  const index = featuredProjectIds.findIndex(featured => featured === id);
  return index < 0 ? featuredProjectIds.length : index;
}
