/**
 * Presence Hooks
 * Real-time user presence tracking
 */

import { useState, useEffect, useCallback } from 'react';
import { getRealtimeService } from '../services/realtime-service';
import type { UserPresence, PresenceStatus, CursorPosition } from '../types';

export const usePresence = (roomId: string, config?: any) => {
  const [presence, setPresence] = useState<UserPresence[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserPresence | null>(null);

  useEffect(() => {
    if (!config) return;

    const service = getRealtimeService(config);

    const handleConnected = () => {
      setIsConnected(true);
      service.subscribeTPresence(roomId);
    };

    const handleDisconnected = () => {
      setIsConnected(false);
      setPresence([]);
    };

    const handlePresenceUpdate = (data: { users: UserPresence[] }) => {
      setPresence(data.users);
    };

    const handleUserJoined = (user: UserPresence) => {
      setPresence((prev) => [...prev, user]);
    };

    const handleUserLeft = (data: { userId: string }) => {
      setPresence((prev) => prev.filter((u) => u.userId !== data.userId));
    };

    service.on('connected', handleConnected);
    service.on('disconnected', handleDisconnected);
    service.on('presence:update', handlePresenceUpdate);
    service.on('presence:user_joined', handleUserJoined);
    service.on('presence:user_left', handleUserLeft);

    service.connect();

    return () => {
      service.off('connected', handleConnected);
      service.off('disconnected', handleDisconnected);
      service.off('presence:update', handlePresenceUpdate);
      service.off('presence:user_joined', handleUserJoined);
      service.off('presence:user_left', handleUserLeft);
      service.unsubscribePresence(roomId);
    };
  }, [roomId, config]);

  const updateStatus = useCallback((status: PresenceStatus) => {
    if (!config) return;
    const service = getRealtimeService(config);
    service.updatePresence(status);
  }, [config]);

  const updateCursor = useCallback((position: CursorPosition) => {
    if (!config) return;
    const service = getRealtimeService(config);
    service.updateCursor(position);
  }, [config]);

  return {
    presence,
    isConnected,
    currentUser,
    updateStatus,
    updateCursor,
  };
};

export default usePresence;
