/**
 * PresenceIndicator Component
 * Show active users with avatars
 * LOC Target: 200
 */

'use client';

import React, { useState } from 'react';
import { usePresence } from '../hooks/use-presence';
import type { UserPresence } from '../types';

interface PresenceIndicatorProps {
  roomId: string;
  wsConfig: any;
  maxVisible?: number;
}

export const PresenceIndicator: React.FC<PresenceIndicatorProps> = ({
  roomId,
  wsConfig,
  maxVisible = 5,
}) => {
  const { presence, isConnected } = usePresence(roomId, wsConfig);
  const [showAll, setShowAll] = useState(false);

  const visibleUsers = showAll ? presence : presence.slice(0, maxVisible);
  const hiddenCount = Math.max(0, presence.length - maxVisible);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: 'bg-green-500',
      idle: 'bg-yellow-500',
      away: 'bg-gray-500',
    };
    return colors[status] || 'bg-gray-500';
  };

  if (!isConnected) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <div className="w-2 h-2 rounded-full bg-gray-400" />
        <span>Connecting...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {visibleUsers.map((user) => (
          <div
            key={user.userId}
            className="relative group"
            title={user.userName}
          >
            <img
              src={user.userAvatar || '/default-avatar.png'}
              alt={user.userName}
              className="w-8 h-8 rounded-full border-2 border-white"
              style={{ borderColor: user.color }}
            />
            <span
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${getStatusColor(user.status)}`}
            />

            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              {user.userName}
              <div className="text-xs text-gray-400">{user.status}</div>
            </div>
          </div>
        ))}
        {hiddenCount > 0 && !showAll && (
          <button
            onClick={() => setShowAll(true)}
            className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs font-medium text-gray-600 hover:bg-gray-300"
          >
            +{hiddenCount}
          </button>
        )}
      </div>

      <span className="text-sm text-gray-600">
        {presence.length} {presence.length === 1 ? 'person' : 'people'} online
      </span>
    </div>
  );
};

export default PresenceIndicator;
