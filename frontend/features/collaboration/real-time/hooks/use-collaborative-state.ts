/**
 * Collaborative State Hook
 * Manage shared state with operational transform
 */

import { useState, useEffect, useCallback } from 'react';
import { getRealtimeService } from '../services/realtime-service';
import type { CollaborativeState, Operation, DocumentLock } from '../types';

export const useCollaborativeState = <T = any>(
  documentId: string,
  initialState: T,
  config?: any
) => {
  const [state, setState] = useState<CollaborativeState<T>>({
    documentId,
    version: 0,
    data: initialState,
    lastModifiedBy: '',
    lastModifiedAt: new Date(),
    locks: [],
  });
  const [isLocked, setIsLocked] = useState(false);
  const [pendingOperations, setPendingOperations] = useState<Operation[]>([]);

  useEffect(() => {
    if (!config) return;

    const service = getRealtimeService(config);

    const handleDocumentUpdate = (data: {
      documentId: string;
      operation: Operation;
      version: number;
    }) => {
      if (data.documentId !== documentId) return;

      // Apply operation and update state
      setState((prev) => ({
        ...prev,
        version: data.version,
        lastModifiedBy: data.operation.userId,
        lastModifiedAt: new Date(),
      }));
    };

    const handleDocumentLocked = (data: DocumentLock) => {
      if (data.documentId !== documentId) return;
      setIsLocked(true);
      setState((prev) => ({
        ...prev,
        locks: [...prev.locks, data],
      }));
    };

    const handleDocumentUnlocked = (data: { documentId: string; userId: string }) => {
      if (data.documentId !== documentId) return;
      setState((prev) => ({
        ...prev,
        locks: prev.locks.filter((lock) => lock.userId !== data.userId),
      }));
      setIsLocked(false);
    };

    service.on('document:update', handleDocumentUpdate);
    service.on('document:locked', handleDocumentLocked);
    service.on('document:unlocked', handleDocumentUnlocked);

    service.subscribeDocument(documentId);

    return () => {
      service.off('document:update', handleDocumentUpdate);
      service.off('document:locked', handleDocumentLocked);
      service.off('document:unlocked', handleDocumentUnlocked);
      service.unsubscribeDocument(documentId);
    };
  }, [documentId, config]);

  const applyOperation = useCallback(
    (operation: Operation) => {
      if (!config) return;
      const service = getRealtimeService(config);
      service.sendOperation(documentId, operation);
      setPendingOperations((prev) => [...prev, operation]);
    },
    [documentId, config]
  );

  const requestLock = useCallback(() => {
    if (!config) return;
    const service = getRealtimeService(config);
    service.requestLock(documentId);
  }, [documentId, config]);

  const releaseLock = useCallback(() => {
    if (!config) return;
    const service = getRealtimeService(config);
    service.releaseLock(documentId);
  }, [documentId, config]);

  return {
    state,
    isLocked,
    pendingOperations,
    applyOperation,
    requestLock,
    releaseLock,
  };
};

export default useCollaborativeState;
