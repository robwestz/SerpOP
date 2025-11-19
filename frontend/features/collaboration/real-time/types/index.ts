/**
 * Real-Time Collaboration Types
 * WebSocket presence and collaborative editing
 */

export enum PresenceStatus {
  ACTIVE = 'active',
  IDLE = 'idle',
  AWAY = 'away',
}

export enum CursorEventType {
  CURSOR_MOVE = 'cursor:move',
  CURSOR_LEAVE = 'cursor:leave',
  SELECTION_CHANGE = 'selection:change',
}

export enum DocumentEventType {
  DOCUMENT_UPDATE = 'document:update',
  DOCUMENT_LOCK = 'document:lock',
  DOCUMENT_UNLOCK = 'document:unlock',
}

export interface UserPresence {
  userId: string;
  userName: string;
  userAvatar?: string;
  status: PresenceStatus;
  color: string;
  lastSeen: Date;
  currentPage?: string;
  cursorPosition?: CursorPosition;
}

export interface CursorPosition {
  x: number;
  y: number;
  elementId?: string;
}

export interface TextSelection {
  start: number;
  end: number;
  text: string;
}

export interface DocumentLock {
  documentId: string;
  userId: string;
  userName: string;
  lockedAt: Date;
  expiresAt: Date;
}

export interface CollaborativeState<T = any> {
  documentId: string;
  version: number;
  data: T;
  lastModifiedBy: string;
  lastModifiedAt: Date;
  locks: DocumentLock[];
}

export interface Operation {
  type: 'insert' | 'delete' | 'update';
  path: string[];
  value?: any;
  oldValue?: any;
  timestamp: Date;
  userId: string;
}

export interface OperationTransform {
  apply(op: Operation, state: any): any;
  transform(op1: Operation, op2: Operation): [Operation, Operation];
}

export interface WebSocketConfig {
  url: string;
  reconnect?: boolean;
  reconnectInterval?: number;
  heartbeatInterval?: number;
}

export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: Date;
}

export interface PresenceUpdatePayload {
  userId: string;
  status: PresenceStatus;
  cursorPosition?: CursorPosition;
}

export interface CursorMovePayload {
  userId: string;
  position: CursorPosition;
}

export interface DocumentUpdatePayload {
  documentId: string;
  operation: Operation;
  version: number;
}

export default {
  PresenceStatus,
  CursorEventType,
  DocumentEventType,
};
