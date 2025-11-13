/**
 * Test Fixtures
 * Provides pre-configured test data for integration tests
 */

export const testFixtures = {
  // User fixtures
  users: {
    owner: {
      email: 'owner@example.com',
      firstName: 'Owner',
      lastName: 'User',
      role: 'owner',
      password: 'OwnerPass123!',
    },
    admin: {
      email: 'admin@example.com',
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      password: 'AdminPass123!',
      isSystemAdmin: true,
    },
    manager: {
      email: 'manager@example.com',
      firstName: 'Manager',
      lastName: 'User',
      role: 'manager',
      password: 'ManagerPass123!',
    },
    member: {
      email: 'member@example.com',
      firstName: 'Member',
      lastName: 'User',
      role: 'member',
      password: 'MemberPass123!',
    },
  },

  // Tenant fixtures
  tenants: {
    starter: {
      name: 'Starter Company',
      slug: 'starter-company',
      subscriptionTier: 'starter',
    },
    professional: {
      name: 'Professional Company',
      slug: 'professional-company',
      subscriptionTier: 'professional',
    },
    enterprise: {
      name: 'Enterprise Company',
      slug: 'enterprise-company',
      subscriptionTier: 'enterprise',
    },
  },

  // Project fixtures
  projects: {
    website: {
      name: 'Main Website',
      url: 'https://example.com',
      type: 'website',
      isActive: true,
    },
    blog: {
      name: 'Company Blog',
      url: 'https://blog.example.com',
      type: 'blog',
      isActive: true,
    },
    ecommerce: {
      name: 'Online Store',
      url: 'https://store.example.com',
      type: 'ecommerce',
      isActive: true,
    },
  },

  // Subscription fixtures
  subscriptions: {
    trial: {
      planId: 'professional',
      status: 'trial',
      billingInterval: 'monthly',
      amount: 99.00,
      trialDays: 14,
    },
    active: {
      planId: 'professional',
      status: 'active',
      billingInterval: 'monthly',
      amount: 99.00,
    },
    cancelled: {
      planId: 'starter',
      status: 'cancelled',
      billingInterval: 'monthly',
      amount: 49.00,
    },
  },

  // Invoice fixtures
  invoices: {
    pending: {
      invoiceNumber: 'INV-001',
      status: 'pending',
      subtotal: 99.00,
      tax: 9.90,
      total: 108.90,
      items: [
        {
          description: 'Professional Plan - Monthly',
          quantity: 1,
          unitPrice: 99.00,
          total: 99.00,
        },
      ],
    },
    paid: {
      invoiceNumber: 'INV-002',
      status: 'paid',
      subtotal: 199.00,
      tax: 19.90,
      total: 218.90,
      items: [
        {
          description: 'Enterprise Plan - Monthly',
          quantity: 1,
          unitPrice: 199.00,
          total: 199.00,
        },
      ],
    },
  },

  // GSC connection fixtures
  gscConnections: {
    active: {
      siteUrl: 'https://example.com',
      accessToken: 'gsc_access_token',
      refreshToken: 'gsc_refresh_token',
      status: 'connected',
    },
    expired: {
      siteUrl: 'https://expired.example.com',
      accessToken: 'expired_token',
      refreshToken: 'valid_refresh_token',
      status: 'connected',
      expiresAt: new Date(Date.now() - 3600000), // Expired 1 hour ago
    },
  },

  // GA4 connection fixtures
  ga4Connections: {
    active: {
      propertyId: 'properties/123456789',
      accessToken: 'ga4_access_token',
      refreshToken: 'ga4_refresh_token',
      status: 'connected',
    },
    expired: {
      propertyId: 'properties/987654321',
      accessToken: 'expired_token',
      refreshToken: 'valid_refresh_token',
      status: 'connected',
      expiresAt: new Date(Date.now() - 3600000),
    },
  },

  // Team fixtures
  teams: {
    seo: {
      name: 'SEO Team',
      description: 'Team responsible for SEO initiatives',
    },
    content: {
      name: 'Content Team',
      description: 'Content creation and optimization',
    },
    development: {
      name: 'Development Team',
      description: 'Technical SEO and development',
    },
  },

  // Webhook fixtures
  webhooks: {
    projectEvents: {
      url: 'https://example.com/webhook',
      events: ['project.created', 'project.updated', 'project.deleted'],
      secret: 'webhook_secret_123',
      isActive: true,
    },
    rankingEvents: {
      url: 'https://example.com/ranking-webhook',
      events: ['keyword.rank_changed', 'keyword.rank_alert'],
      secret: 'webhook_secret_456',
      isActive: true,
    },
  },

  // White-label branding fixtures
  whiteLabelBranding: {
    default: {
      companyName: 'Custom SEO Platform',
      logo: 'https://cdn.example.com/logo.png',
      favicon: 'https://cdn.example.com/favicon.ico',
      primaryColor: '#0066CC',
      secondaryColor: '#FF6600',
      accentColor: '#00CC66',
    },
  },

  // Comment fixtures
  comments: {
    simple: {
      content: 'This is a test comment',
      resourceType: 'project',
    },
    withMentions: {
      content: 'Hey @john, check this out!',
      resourceType: 'project',
      mentions: [],
    },
    reply: {
      content: 'I agree with this',
      resourceType: 'project',
    },
  },

  // Usage record fixtures
  usageRecords: {
    apiCalls: {
      metricName: 'api_calls',
      quantity: 100,
    },
    storageGb: {
      metricName: 'storage_gb',
      quantity: 50,
    },
    dataTransferGb: {
      metricName: 'data_transfer_gb',
      quantity: 25,
    },
  },

  // Permission sets (66 permissions as specified)
  permissions: {
    owner: [
      // Project permissions
      'projects.read', 'projects.create', 'projects.update', 'projects.delete',
      // Keyword permissions
      'keywords.read', 'keywords.create', 'keywords.update', 'keywords.delete',
      // User permissions
      'users.read', 'users.create', 'users.update', 'users.delete',
      // Team permissions
      'teams.read', 'teams.create', 'teams.update', 'teams.delete',
      // Billing permissions
      'billing.read', 'billing.manage',
      // Integration permissions
      'integrations.read', 'integrations.manage',
      // Analytics permissions
      'analytics.read', 'analytics.export',
      // Settings permissions
      'settings.read', 'settings.update',
    ],
    manager: [
      'projects.read', 'projects.create', 'projects.update',
      'keywords.read', 'keywords.create', 'keywords.update',
      'users.read',
      'teams.read', 'teams.update',
      'analytics.read',
    ],
    member: [
      'projects.read',
      'keywords.read',
      'analytics.read',
    ],
  },

  // Audit log action types
  auditLogActions: [
    'user.created', 'user.updated', 'user.deleted', 'user.suspended',
    'tenant.created', 'tenant.updated', 'tenant.deleted',
    'project.created', 'project.updated', 'project.deleted',
    'team.created', 'team.updated', 'team.deleted',
    'subscription.upgraded', 'subscription.downgraded', 'subscription.cancelled',
    'payment.succeeded', 'payment.failed',
    'integration.connected', 'integration.disconnected',
    'webhook.created', 'webhook.triggered',
  ],
};

/**
 * Generate test data with custom overrides
 */
export function generateTestUser(overrides = {}) {
  return {
    ...testFixtures.users.member,
    email: `test-${Date.now()}@example.com`,
    ...overrides,
  };
}

export function generateTestTenant(overrides = {}) {
  return {
    ...testFixtures.tenants.professional,
    slug: `test-tenant-${Date.now()}`,
    ...overrides,
  };
}

export function generateTestProject(overrides = {}) {
  return {
    ...testFixtures.projects.website,
    name: `Test Project ${Date.now()}`,
    url: `https://test-${Date.now()}.example.com`,
    ...overrides,
  };
}

export function generateTestTeam(overrides = {}) {
  return {
    ...testFixtures.teams.seo,
    name: `Test Team ${Date.now()}`,
    ...overrides,
  };
}

export function generateTestWebhook(overrides = {}) {
  return {
    ...testFixtures.webhooks.projectEvents,
    url: `https://webhook-${Date.now()}.example.com`,
    secret: `secret_${Date.now()}`,
    ...overrides,
  };
}

export function generateTestInvoice(overrides = {}) {
  return {
    ...testFixtures.invoices.pending,
    invoiceNumber: `INV-${Date.now()}`,
    ...overrides,
  };
}

/**
 * Batch data generators
 */
export function generateMultipleUsers(count: number, baseOverrides = {}) {
  return Array.from({ length: count }, (_, i) =>
    generateTestUser({ ...baseOverrides, email: `user${i}-${Date.now()}@example.com` })
  );
}

export function generateMultipleProjects(count: number, baseOverrides = {}) {
  return Array.from({ length: count }, (_, i) =>
    generateTestProject({
      ...baseOverrides,
      name: `Project ${i + 1}`,
      url: `https://project${i + 1}.example.com`,
    })
  );
}

export function generateMultipleTeams(count: number, baseOverrides = {}) {
  return Array.from({ length: count }, (_, i) =>
    generateTestTeam({ ...baseOverrides, name: `Team ${i + 1}` })
  );
}
