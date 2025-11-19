'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/lib/store/auth-store';
import { useToast } from './useToast';

export interface Notification {
  id: string;
  type: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  message: string;
  metadata?: Record<string, any>;
  actionUrl?: string;
  actionLabel?: string;
  read: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UseNotificationsOptions {
  /**
   * Auto-connect on mount
   * @default true
   */
  autoConnect?: boolean;

  /**
   * Show toast notifications
   * @default true
   */
  showToasts?: boolean;

  /**
   * Toast duration in ms
   * @default 5000
   */
  toastDuration?: number;

  /**
   * Backend URL
   * @default process.env.NEXT_PUBLIC_API_URL or 'http://localhost:3000'
   */
  apiUrl?: string;
}

/**
 * Hook for managing real-time notifications
 *
 * Features:
 * - WebSocket connection to notifications server
 * - Real-time notification delivery
 * - Unread count tracking
 * - Mark as read functionality
 * - Toast notifications
 * - Auto-reconnect on disconnect
 *
 * @example
 * ```tsx
 * const {
 *   notifications,
 *   unreadCount,
 *   markAsRead,
 *   markAllAsRead,
 *   deleteNotification,
 *   isConnected,
 * } = useNotifications();
 * ```
 */
export function useNotifications(options: UseNotificationsOptions = {}) {
  const {
    autoConnect = true,
    showToasts = true,
    toastDuration = 5000,
    apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  } = options;

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const { toast } = useToast();
  const user = useAuthStore((state) => state.user);
  const tenantId = useAuthStore((state) => state.tenantId);

  /**
   * Connect to WebSocket server
   */
  const connect = useCallback(() => {
    if (!user || !tenantId || socketRef.current?.connected) {
      return;
    }

    const socket = io(`${apiUrl}/notifications`, {
      query: {
        userId: user.id,
        tenantId,
      },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log('Connected to notifications server');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from notifications server');
      setIsConnected(false);
    });

    socket.on('notification', (notification: Notification) => {
      console.log('New notification:', notification);

      // Add to notifications list
      setNotifications((prev) => [notification, ...prev]);

      // Update unread count
      setUnreadCount((prev) => prev + 1);

      // Show toast if enabled
      if (showToasts) {
        toast({
          title: notification.title,
          description: notification.message,
          variant: notification.priority === 'urgent' || notification.priority === 'high'
            ? 'destructive'
            : 'default',
          duration: toastDuration,
        });
      }
    });

    socket.on('unread-count', ({ count }: { count: number }) => {
      console.log('Unread count updated:', count);
      setUnreadCount(count);
    });

    socket.on('notifications-history', ({ notifications: history }: { notifications: Notification[] }) => {
      console.log('Received notifications history:', history.length);
      setNotifications(history);
    });

    socketRef.current = socket;
  }, [user, tenantId, apiUrl, showToasts, toastDuration, toast]);

  /**
   * Disconnect from WebSocket server
   */
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    }
  }, []);

  /**
   * Mark notification as read
   */
  const markAsRead = useCallback((notificationId: string) => {
    if (!socketRef.current) return;

    socketRef.current.emit('mark-as-read', { notificationId });

    // Optimistically update local state
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId
          ? { ...n, read: true, readAt: new Date() }
          : n
      )
    );

    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(() => {
    if (!socketRef.current) return;

    socketRef.current.emit('mark-all-as-read');

    // Optimistically update local state
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read: true, readAt: new Date() }))
    );

    setUnreadCount(0);
  }, []);

  /**
   * Delete notification
   */
  const deleteNotification = useCallback((notificationId: string) => {
    if (!socketRef.current) return;

    socketRef.current.emit('delete-notification', { notificationId });

    // Optimistically update local state
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));

    setUnreadCount((prev) => {
      const notification = notifications.find((n) => n.id === notificationId);
      return notification && !notification.read ? Math.max(0, prev - 1) : prev;
    });
  }, [notifications]);

  /**
   * Refresh notifications from server
   */
  const refresh = useCallback(async () => {
    // This would call the REST API to fetch latest notifications
    // For now, we rely on WebSocket updates
  }, []);

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect && user && tenantId) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [autoConnect, user, tenantId, connect, disconnect]);

  return {
    notifications,
    unreadCount,
    isConnected,
    connect,
    disconnect,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh,
  };
}
