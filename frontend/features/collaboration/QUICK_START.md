# Quick Start Guide - Team Collaboration System

## 🚀 Getting Started in 5 Minutes

### Installation

All dependencies should already be installed. If not:

```bash
npm install @tanstack/react-query axios
```

### Basic Usage

#### 1. Team Management

```tsx
import { TeamManager, InvitationSystem, PermissionManager } from '@/features/collaboration';
import { TeamRole } from '@/features/collaboration/team/types';

function TeamPage() {
  const [showInvites, setShowInvites] = useState(false);

  return (
    <div className="space-y-6">
      {/* Team Members Table */}
      <TeamManager
        teamId="team-123"
        currentUserRole={TeamRole.ADMIN}
        currentUserId="user-456"
        onInviteClick={() => setShowInvites(true)}
      />

      {/* Invitation System */}
      {showInvites && (
        <InvitationSystem
          teamId="team-123"
          currentUserRole={TeamRole.ADMIN}
          isOpen={showInvites}
          onClose={() => setShowInvites(false)}
        />
      )}

      {/* Permission Manager */}
      <PermissionManager
        teamId="team-123"
        currentUserRole={TeamRole.OWNER}
      />
    </div>
  );
}
```

#### 2. Activity Feed

```tsx
import { ActivityFeed, AuditLogViewer } from '@/features/collaboration';
import { ActivityType } from '@/features/collaboration/activity/types';

function ActivityPage() {
  return (
    <div className="space-y-6">
      {/* Real-time Activity Stream */}
      <ActivityFeed
        teamId="team-123"
        limit={50}
        filterTypes={[
          ActivityType.TEAM_MEMBER_ADDED,
          ActivityType.PROJECT_CREATED,
        ]}
      />

      {/* Audit Log Viewer */}
      <AuditLogViewer teamId="team-123" />
    </div>
  );
}
```

#### 3. Comments

```tsx
import { CommentSystem } from '@/features/collaboration';

function DocumentPage() {
  return (
    <div>
      <h1>Project Document</h1>

      {/* Comment System */}
      <CommentSystem
        teamId="team-123"
        threadId="document-456"
      />
    </div>
  );
}
```

#### 4. Real-Time Collaboration

```tsx
import {
  PresenceIndicator,
  LiveCursor,
  CollaborativeEditor,
} from '@/features/collaboration';

const wsConfig = {
  url: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws',
  reconnect: true,
  reconnectInterval: 3000,
  heartbeatInterval: 30000,
};

function CollaborativePage() {
  return (
    <div>
      {/* Show Active Users */}
      <PresenceIndicator
        roomId="room-123"
        wsConfig={wsConfig}
        maxVisible={5}
      />

      {/* Live Cursors */}
      <LiveCursor
        roomId="room-123"
        wsConfig={wsConfig}
      />

      {/* Collaborative Editor */}
      <CollaborativeEditor
        documentId="doc-123"
        initialContent="Start typing..."
        wsConfig={wsConfig}
        onSave={(content) => console.log('Saved:', content)}
      />
    </div>
  );
}
```

## 🔧 Configuration

### Environment Variables

Create a `.env.local` file:

```bash
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001/ws

# Feature Flags (optional)
NEXT_PUBLIC_ENABLE_REALTIME=true
NEXT_PUBLIC_ENABLE_COMMENTS=true
```

### React Query Provider

Wrap your app with React Query:

```tsx
// app/layout.tsx or _app.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

## 📖 Common Use Cases

### 1. Invite Multiple Users

```tsx
import { useBulkCreateInvitations } from '@/features/collaboration';

function BulkInvite() {
  const bulkInvite = useBulkCreateInvitations('team-123');

  const handleBulkInvite = async () => {
    const invitations = [
      { email: 'user1@example.com', role: TeamRole.MEMBER },
      { email: 'user2@example.com', role: TeamRole.VIEWER },
      { email: 'user3@example.com', role: TeamRole.ADMIN },
    ];

    await bulkInvite.mutateAsync(invitations);
  };

  return (
    <button onClick={handleBulkInvite}>
      Invite 3 Users
    </button>
  );
}
```

### 2. Check Permissions

```tsx
import { useHasPermission } from '@/features/collaboration';
import { PermissionCategory, PermissionAction } from '@/features/collaboration/team/types';

function ProtectedFeature({ permissions }) {
  const canEdit = useHasPermission(
    permissions,
    PermissionCategory.PROJECTS,
    PermissionAction.EDIT
  );

  if (!canEdit) {
    return <div>You don't have permission to edit</div>;
  }

  return <ProjectEditor />;
}
```

### 3. Export Audit Logs

```tsx
import { useExportAuditLogs } from '@/features/collaboration';

function ExportButton() {
  const exportLogs = useExportAuditLogs('team-123');

  const handleExport = () => {
    exportLogs.mutate({
      startDate: new Date('2024-01-01'),
      endDate: new Date(),
    });
  };

  return (
    <button onClick={handleExport}>
      Export Logs to CSV
    </button>
  );
}
```

### 4. Real-Time Presence

```tsx
import { usePresence } from '@/features/collaboration';

function PresenceDemo() {
  const { presence, isConnected, updateStatus } = usePresence('room-123', wsConfig);

  useEffect(() => {
    // Update status based on activity
    const timer = setTimeout(() => {
      updateStatus(PresenceStatus.IDLE);
    }, 300000); // 5 minutes

    return () => clearTimeout(timer);
  }, []);

  return (
    <div>
      <p>Connected: {isConnected ? 'Yes' : 'No'}</p>
      <p>Active Users: {presence.length}</p>
      <ul>
        {presence.map((user) => (
          <li key={user.userId}>
            {user.userName} - {user.status}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## 🎨 Styling

The components use Tailwind CSS classes. Make sure your `tailwind.config.js` includes:

```js
module.exports = {
  content: [
    './features/**/*.{js,ts,jsx,tsx}',
    // ... other paths
  ],
  theme: {
    extend: {
      colors: {
        // Custom colors used by components
        primary: {
          50: '#eff6ff',
          // ... full color scale
        },
      },
    },
  },
};
```

## 🐛 Troubleshooting

### Issue: "WebSocket connection failed"

**Solution:** Check that your WebSocket server is running and the URL is correct:

```bash
# Check WebSocket URL
echo $NEXT_PUBLIC_WS_URL

# Test WebSocket connection
wscat -c ws://localhost:3001/ws
```

### Issue: "React Query not working"

**Solution:** Ensure QueryClientProvider wraps your app:

```tsx
// Verify in your browser console
import { useQueryClient } from '@tanstack/react-query';

function Debug() {
  const queryClient = useQueryClient();
  console.log('Query Client:', queryClient);
  return null;
}
```

### Issue: "Permission checks not working"

**Solution:** Verify user permissions are loaded:

```tsx
import { useTeamMember } from '@/features/collaboration';

function DebugPermissions({ teamId, memberId }) {
  const { data: member } = useTeamMember(teamId, memberId);
  console.log('Permissions:', member?.permissions);
  return null;
}
```

## 📚 Next Steps

1. **Read the full README:** `/frontend/features/collaboration/README.md`
2. **Check type definitions:** Each module has a `types/index.ts`
3. **Explore hooks:** Look at the hooks for advanced usage
4. **Customize components:** All components accept props for customization

## 🔗 Useful Links

- **Module Documentation:** See README.md in each module folder
- **Type Definitions:** Check `types/index.ts` files
- **API Reference:** See service files for available methods
- **Examples:** Check component files for usage patterns

## 💡 Pro Tips

1. **Optimistic Updates:** All mutations support optimistic updates
2. **Caching:** React Query caches data automatically
3. **Real-Time:** WebSocket reconnects automatically
4. **Permissions:** Check permissions at component level
5. **Error Handling:** All hooks return error states

---

**Need Help?** Check the comprehensive README.md or COLLABORATION_SYSTEM_SUMMARY.md

**Version:** 1.0.0
**Last Updated:** November 13, 2025
