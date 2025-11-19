/**
 * Command Registry
 *
 * Defines all available commands for the Command Palette.
 * Users can access these via CMD+K (Mac) or CTRL+K (Windows/Linux).
 */

export interface Command {
  id: string;
  label: string;
  description?: string;
  keywords?: string[];
  icon?: string;
  shortcut?: string;
  section: 'navigation' | 'actions' | 'integrations' | 'settings' | 'help';
  action: () => void | Promise<void>;
  condition?: () => boolean; // Show command only if condition is met
}

export interface CommandSection {
  id: string;
  label: string;
  priority: number;
}

export const commandSections: CommandSection[] = [
  { id: 'navigation', label: 'Navigation', priority: 1 },
  { id: 'actions', label: 'Actions', priority: 2 },
  { id: 'integrations', label: 'Integrations', priority: 3 },
  { id: 'settings', label: 'Settings', priority: 4 },
  { id: 'help', label: 'Help & Support', priority: 5 },
];

/**
 * Get all available commands
 * This is called by CommandPalette to get the command list
 */
export function getCommands(router: any, user: any): Command[] {
  return [
    // ============================================
    // Navigation Commands
    // ============================================
    {
      id: 'nav-dashboard',
      label: 'Go to Dashboard',
      description: 'Navigate to main dashboard',
      keywords: ['home', 'overview', 'main'],
      icon: '📊',
      shortcut: 'G then D',
      section: 'navigation',
      action: () => router.push('/dashboard'),
    },
    {
      id: 'nav-keywords',
      label: 'Go to Keywords',
      description: 'Navigate to keyword tracking',
      keywords: ['keywords', 'research', 'tracking'],
      icon: '🔑',
      shortcut: 'G then K',
      section: 'navigation',
      action: () => router.push('/dashboard/keywords/tracking'),
    },
    {
      id: 'nav-rankings',
      label: 'Go to Rankings',
      description: 'Navigate to rank tracking',
      keywords: ['rankings', 'positions', 'serp'],
      icon: '📈',
      shortcut: 'G then R',
      section: 'navigation',
      action: () => router.push('/dashboard/rankings'),
    },
    {
      id: 'nav-backlinks',
      label: 'Go to Backlinks',
      description: 'Navigate to backlink analysis',
      keywords: ['backlinks', 'links', 'referring domains'],
      icon: '🔗',
      shortcut: 'G then B',
      section: 'navigation',
      action: () => router.push('/dashboard/backlinks'),
    },
    {
      id: 'nav-audit',
      label: 'Go to Site Audit',
      description: 'Navigate to technical SEO audit',
      keywords: ['audit', 'technical', 'seo', 'errors'],
      icon: '🔍',
      shortcut: 'G then A',
      section: 'navigation',
      action: () => router.push('/dashboard/audit'),
    },
    {
      id: 'nav-projects',
      label: 'Go to Projects',
      description: 'Manage your projects',
      keywords: ['projects', 'sites', 'domains'],
      icon: '📁',
      shortcut: 'G then P',
      section: 'navigation',
      action: () => router.push('/dashboard/projects'),
    },
    {
      id: 'nav-settings',
      label: 'Go to Settings',
      description: 'Account and preferences',
      keywords: ['settings', 'preferences', 'account'],
      icon: '⚙️',
      shortcut: 'G then S',
      section: 'navigation',
      action: () => router.push('/dashboard/settings'),
    },

    // ============================================
    // Action Commands
    // ============================================
    {
      id: 'action-new-project',
      label: 'Create New Project',
      description: 'Add a new website to track',
      keywords: ['new', 'create', 'add', 'project', 'website'],
      icon: '➕',
      shortcut: 'C then P',
      section: 'actions',
      action: () => {
        // TODO: Open create project modal
        router.push('/dashboard/projects?action=create');
      },
    },
    {
      id: 'action-new-keyword',
      label: 'Add Keywords',
      description: 'Add keywords to track',
      keywords: ['new', 'add', 'keyword', 'track'],
      icon: '🎯',
      shortcut: 'C then K',
      section: 'actions',
      action: () => {
        // TODO: Open add keyword modal
        router.push('/dashboard/keywords/tracking?action=add');
      },
    },
    {
      id: 'action-run-audit',
      label: 'Run Site Audit',
      description: 'Start a new technical audit',
      keywords: ['run', 'start', 'audit', 'scan'],
      icon: '▶️',
      section: 'actions',
      action: async () => {
        // TODO: Trigger audit
        console.log('Running audit...');
      },
    },
    {
      id: 'action-export-data',
      label: 'Export Data',
      description: 'Download data as CSV/PDF/Excel',
      keywords: ['export', 'download', 'csv', 'pdf', 'excel'],
      icon: '📥',
      section: 'actions',
      action: () => {
        // TODO: Open export modal
        console.log('Opening export dialog...');
      },
    },
    {
      id: 'action-refresh-data',
      label: 'Refresh Data',
      description: 'Sync latest data from integrations',
      keywords: ['refresh', 'sync', 'update', 'reload'],
      icon: '🔄',
      shortcut: 'Cmd+R',
      section: 'actions',
      action: async () => {
        // TODO: Trigger data refresh
        window.location.reload();
      },
    },

    // ============================================
    // Integration Commands
    // ============================================
    {
      id: 'int-google-analytics',
      label: 'Connect Google Analytics',
      description: 'Link your GA4 property',
      keywords: ['google', 'analytics', 'ga4', 'connect'],
      icon: '📊',
      section: 'integrations',
      action: () => router.push('/dashboard/integrations/google-analytics'),
    },
    {
      id: 'int-search-console',
      label: 'Connect Search Console',
      description: 'Link your GSC property',
      keywords: ['google', 'search console', 'gsc', 'connect'],
      icon: '🔍',
      section: 'integrations',
      action: () => router.push('/dashboard/integrations/google-search-console'),
    },
    {
      id: 'int-google-ads',
      label: 'Connect Google Ads',
      description: 'Link your Google Ads account',
      keywords: ['google', 'ads', 'adwords', 'ppc', 'connect'],
      icon: '💰',
      section: 'integrations',
      action: () => router.push('/dashboard/integrations/google-ads'),
    },

    // ============================================
    // Settings Commands
    // ============================================
    {
      id: 'settings-profile',
      label: 'Edit Profile',
      description: 'Update your personal information',
      keywords: ['profile', 'account', 'personal', 'name', 'email'],
      icon: '👤',
      section: 'settings',
      action: () => router.push('/dashboard/settings/profile'),
    },
    {
      id: 'settings-team',
      label: 'Manage Team',
      description: 'Invite and manage team members',
      keywords: ['team', 'members', 'users', 'invite', 'collaborate'],
      icon: '👥',
      section: 'settings',
      action: () => router.push('/dashboard/settings/team'),
      condition: () => user?.role === 'admin' || user?.role === 'owner',
    },
    {
      id: 'settings-billing',
      label: 'Billing & Subscription',
      description: 'Manage your subscription and payment',
      keywords: ['billing', 'subscription', 'payment', 'invoice', 'upgrade'],
      icon: '💳',
      section: 'settings',
      action: () => router.push('/dashboard/settings/billing'),
    },
    {
      id: 'settings-api',
      label: 'API Keys',
      description: 'Manage API keys and webhooks',
      keywords: ['api', 'keys', 'webhooks', 'developer'],
      icon: '🔑',
      section: 'settings',
      action: () => router.push('/dashboard/settings/api'),
    },
    {
      id: 'settings-notifications',
      label: 'Notification Preferences',
      description: 'Configure email and push notifications',
      keywords: ['notifications', 'alerts', 'email', 'preferences'],
      icon: '🔔',
      section: 'settings',
      action: () => router.push('/dashboard/settings/notifications'),
    },

    // ============================================
    // Help & Support Commands
    // ============================================
    {
      id: 'help-docs',
      label: 'Documentation',
      description: 'Browse help articles',
      keywords: ['help', 'docs', 'documentation', 'guide'],
      icon: '📚',
      section: 'help',
      action: () => window.open('https://docs.example.com', '_blank'),
    },
    {
      id: 'help-support',
      label: 'Contact Support',
      description: 'Get help from our team',
      keywords: ['support', 'help', 'contact', 'ticket'],
      icon: '💬',
      section: 'help',
      action: () => router.push('/dashboard/support'),
    },
    {
      id: 'help-shortcuts',
      label: 'Keyboard Shortcuts',
      description: 'View all keyboard shortcuts',
      keywords: ['shortcuts', 'hotkeys', 'keyboard'],
      icon: '⌨️',
      shortcut: '?',
      section: 'help',
      action: () => {
        // TODO: Open shortcuts modal
        console.log('Opening shortcuts modal...');
      },
    },
    {
      id: 'help-feedback',
      label: 'Send Feedback',
      description: 'Report bugs or suggest features',
      keywords: ['feedback', 'bug', 'feature', 'suggestion'],
      icon: '📝',
      section: 'help',
      action: () => {
        // TODO: Open feedback modal
        console.log('Opening feedback modal...');
      },
    },
  ];
}

/**
 * Fuzzy search commands
 */
export function searchCommands(commands: Command[], query: string): Command[] {
  if (!query) return commands;

  const lowerQuery = query.toLowerCase();

  return commands
    .map((command) => {
      let score = 0;

      // Exact label match (highest priority)
      if (command.label.toLowerCase() === lowerQuery) {
        score += 100;
      }

      // Label starts with query
      if (command.label.toLowerCase().startsWith(lowerQuery)) {
        score += 50;
      }

      // Label contains query
      if (command.label.toLowerCase().includes(lowerQuery)) {
        score += 25;
      }

      // Description contains query
      if (command.description?.toLowerCase().includes(lowerQuery)) {
        score += 15;
      }

      // Keywords match
      command.keywords?.forEach((keyword) => {
        if (keyword.toLowerCase().includes(lowerQuery)) {
          score += 10;
        }
      });

      return { ...command, score };
    })
    .filter((command) => command.score > 0)
    .sort((a, b) => (b.score || 0) - (a.score || 0));
}

/**
 * Group commands by section
 */
export function groupCommandsBySection(commands: Command[]): Record<string, Command[]> {
  const grouped: Record<string, Command[]> = {};

  commands.forEach((command) => {
    if (!grouped[command.section]) {
      grouped[command.section] = [];
    }
    grouped[command.section].push(command);
  });

  return grouped;
}
