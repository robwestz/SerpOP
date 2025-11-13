/**
 * LiveCursor Component
 * Real-time cursor visualization
 * LOC Target: 150
 */

'use client';

import React, { useEffect, useState } from 'react';
import { usePresence } from '../hooks/use-presence';
import type { UserPresence, CursorPosition } from '../types';

interface LiveCursorProps {
  roomId: string;
  wsConfig: any;
}

const Cursor: React.FC<{ user: UserPresence }> = ({ user }) => {
  if (!user.cursorPosition) return null;

  return (
    <div
      className="fixed pointer-events-none z-50 transition-all duration-100"
      style={{
        left: `${user.cursorPosition.x}px`,
        top: `${user.cursorPosition.y}px`,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5 3L19 17L12 19L9 14L5 3Z"
          fill={user.color}
          stroke="white"
          strokeWidth="2"
        />
      </svg>
      <div
        className="mt-1 px-2 py-1 rounded text-xs font-medium text-white whitespace-nowrap"
        style={{ backgroundColor: user.color }}
      >
        {user.userName}
      </div>
    </div>
  );
};

export const LiveCursor: React.FC<LiveCursorProps> = ({ roomId, wsConfig }) => {
  const { presence, isConnected, updateCursor } = usePresence(roomId, wsConfig);
  const [localCursor, setLocalCursor] = useState<CursorPosition | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const handleMouseMove = (e: MouseEvent) => {
      const position: CursorPosition = {
        x: e.clientX,
        y: e.clientY,
      };
      setLocalCursor(position);
      updateCursor(position);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isConnected, updateCursor]);

  return (
    <>
      {presence.map((user) => (
        <Cursor key={user.userId} user={user} />
      ))}
    </>
  );
};

export default LiveCursor;
