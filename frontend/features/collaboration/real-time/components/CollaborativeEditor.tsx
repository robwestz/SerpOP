/**
 * CollaborativeEditor Component
 * Text editor with collaborative editing
 * LOC Target: 150
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useCollaborativeState } from '../hooks/use-collaborative-state';
import type { Operation } from '../types';

interface CollaborativeEditorProps {
  documentId: string;
  initialContent: string;
  wsConfig: any;
  onSave?: (content: string) => void;
}

export const CollaborativeEditor: React.FC<CollaborativeEditorProps> = ({
  documentId,
  initialContent,
  wsConfig,
  onSave,
}) => {
  const [content, setContent] = useState(initialContent);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { state, isLocked, applyOperation, requestLock, releaseLock } =
    useCollaborativeState<string>(documentId, initialContent, wsConfig);

  useEffect(() => {
    if (state.data !== content) {
      setContent(state.data);
    }
  }, [state.data]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);

    // Create operation
    const operation: Operation = {
      type: 'update',
      path: [],
      value: newContent,
      oldValue: content,
      timestamp: new Date(),
      userId: 'current-user-id', // Get from auth
    };

    applyOperation(operation);
  };

  const handleFocus = () => {
    requestLock();
  };

  const handleBlur = () => {
    releaseLock();
    if (onSave) {
      onSave(content);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-4 py-3 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-medium">Collaborative Editor</h3>
          {isLocked && (
            <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded">
              Locked by {state.locks[0]?.userName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>Version {state.version}</span>
          {state.lastModifiedBy && (
            <span>• Last edited by {state.lastModifiedBy}</span>
          )}
        </div>
      </div>

      <textarea
        ref={textareaRef}
        value={content}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        disabled={isLocked}
        className="w-full h-96 p-4 border-0 focus:ring-0 resize-none disabled:bg-gray-50"
        placeholder="Start typing..."
      />
    </div>
  );
};

export default CollaborativeEditor;
