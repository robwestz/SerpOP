# Notification System - Real-time Notifications

Complete real-time notification system with WebSocket support, toast notifications, and notification center UI.

## Features

- ✅ Real-time WebSocket notifications
- ✅ Unread count badge
- ✅ Mark as read / Mark all as read
- ✅ Delete notifications
- ✅ Toast notifications for new alerts
- ✅ Auto-reconnect on disconnect
- ✅ Priority levels (low, medium, high, urgent)
- ✅ Action buttons with URLs
- ✅ Connection status indicator
- ✅ Notification history
- ✅ TypeScript fully typed

## Backend Setup

The backend provides:
- Notification entity with TypeORM
- WebSocket gateway (`/notifications` namespace)
- REST API endpoints
- Notification service with helper methods

### Database Migration

The Notification entity will be auto-created on first run (if `synchronize: true`). For production, create a migration:

```bash
cd backend
npm run migration:generate -- src/database/migrations/CreateNotificationTable
npm run migration:run
```

## Frontend Usage

### Basic Integration

Add NotificationCenter to your layout:

```tsx
// app/layout.tsx or components/Header.tsx
import { NotificationCenter } from '@/components/NotificationCenter';

export function Header() {
  return (
    <header>
      {/* Other header items */}
      <NotificationCenter />
    </header>
  );
}
```

### useNotifications Hook

```tsx
import { useNotifications } from '@/hooks/useNotifications';

function MyComponent() {
  const {
    notifications,
    unreadCount,
    isConnected,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications({
    autoConnect: true,
    showToasts: true,
    toastDuration: 5000,
  });

  return (
    <div>
      <p>Unread: {unreadCount}</p>
      <p>Status: {isConnected ? 'Connected' : 'Disconnected'}</p>
    </div>
  );
}
```

## Sending Notifications

### From Backend Service

```typescript
import { NotificationsService } from './modules/notifications/notifications.service';
import { NotificationsGateway } from './modules/notifications/notifications.gateway';

// In your service
constructor(
  private notificationsService: NotificationsService,
  private notificationsGateway: NotificationsGateway,
) {}

async notifyUser() {
  // Create notification in database
  const notification = await this.notificationsService.notifyRankingChange(
    userId,
    tenantId,
    'SEO Marketing',
    15, // old position
    8,  // new position
    'My Project'
  );

  // Send via WebSocket to connected clients
  await this.notificationsGateway.sendToUser(userId, notification);
}
```

### Helper Methods

```typescript
// Ranking change notification
await notificationsService.notifyRankingChange(
  userId,
  tenantId,
  keyword,
  oldPosition,
  newPosition,
  projectName
);

// Integration status
await notificationsService.notifyIntegrationStatus(
  userId,
  tenantId,
  'Google Search Console',
  'connected' | 'disconnected' | 'error',
  'Optional message'
);

// Export complete
await notificationsService.notifyExportComplete(
  userId,
  tenantId,
  'keywords',
  'pdf',
  '/downloads/export-123.pdf'
);

// System notification
await notificationsService.notifySystem(
  userId,
  tenantId,
  'System Maintenance',
  'Scheduled maintenance window on Friday 10PM-11PM',
  NotificationPriority.HIGH,
  { maintenanceWindow: '2024-01-15T22:00:00Z' }
);
```

## REST API Endpoints

```
GET    /api/notifications                 - Get all notifications
GET    /api/notifications/unread-count    - Get unread count
GET    /api/notifications/:id             - Get single notification
POST   /api/notifications                 - Create notification (admin)
POST   /api/notifications/:id/read        - Mark as read
POST   /api/notifications/read-all        - Mark all as read
DELETE /api/notifications/:id             - Delete notification
DELETE /api/notifications                 - Delete all notifications
```

## WebSocket Events

### Client -> Server

```typescript
// Mark notification as read
socket.emit('mark-as-read', { notificationId: '123' });

// Mark all as read
socket.emit('mark-all-as-read');

// Delete notification
socket.emit('delete-notification', { notificationId: '123' });
```

### Server -> Client

```typescript
// New notification
socket.on('notification', (notification: Notification) => {
  console.log('New notification:', notification);
});

// Unread count update
socket.on('unread-count', ({ count }) => {
  console.log('Unread count:', count);
});

// Notification history (on connect)
socket.on('notifications-history', ({ notifications }) => {
  console.log('History:', notifications);
});
```

## Notification Types

```typescript
enum NotificationType {
  RANKING_CHANGE = 'ranking_change',      // 📈
  KEYWORD_ALERT = 'keyword_alert',        // 🔔
  INTEGRATION_STATUS = 'integration_status', // 🔗
  SYSTEM = 'system',                      // ⚙️
  EXPORT_COMPLETE = 'export_complete',    // 📄
  REPORT_READY = 'report_ready',          // 📊
  TEAM_MENTION = 'team_mention',          // 👥
  PROJECT_UPDATE = 'project_update',      // 📝
}
```

## Notification Priority

```typescript
enum NotificationPriority {
  LOW = 'low',        // Secondary badge, no urgency
  MEDIUM = 'medium',  // Default badge
  HIGH = 'high',      // Red badge
  URGENT = 'urgent',  // Red badge + persistent toast
}
```

## Customization

### Custom Toast Behavior

```tsx
const { notifications } = useNotifications({
  showToasts: true,
  toastDuration: 10000, // 10 seconds
});
```

### Disable Auto-Connect

```tsx
const { connect, disconnect } = useNotifications({
  autoConnect: false,
});

// Manually connect
useEffect(() => {
  connect();
  return () => disconnect();
}, []);
```

### Custom Notification Center Styling

The NotificationCenter component uses Tailwind CSS and can be customized:

```tsx
// Fork the component and modify styles
<div className="custom-notification-center">
  {/* Your custom UI */}
</div>
```

## Environment Variables

```bash
# Backend
FRONTEND_URL=http://localhost:3001

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## Testing

### Backend Test

```bash
cd backend
npm run test -- notifications
```

### Frontend Test

```tsx
import { render, screen } from '@testing-library/react';
import { NotificationCenter } from './NotificationCenter';

jest.mock('@/hooks/useNotifications', () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    isConnected: true,
    markAsRead: jest.fn(),
    markAllAsRead: jest.fn(),
    deleteNotification: jest.fn(),
  }),
}));

test('renders notification center', () => {
  render(<NotificationCenter />);
  expect(screen.getByRole('button')).toBeInTheDocument();
});
```

## Production Considerations

1. **Authentication**: Implement proper JWT verification in WebSocket gateway
2. **Scalability**: Use Redis adapter for Socket.IO in multi-instance deployments
3. **Cleanup**: Run periodic cleanup of old notifications
4. **Rate Limiting**: Implement rate limiting for notification creation
5. **Monitoring**: Track WebSocket connections and notification delivery

## Troubleshooting

### WebSocket not connecting

- Check CORS settings in gateway
- Verify `NEXT_PUBLIC_API_URL` is correct
- Check browser console for errors
- Ensure Socket.IO client version matches server

### Notifications not received

- Check WebSocket connection status
- Verify userId and tenantId in handshake
- Check backend logs for errors
- Ensure notification is sent to correct room

### High memory usage

- Implement notification cleanup
- Limit notification history per user
- Use pagination for old notifications

## License

Part of SEO Intelligence Platform - Internal use only
