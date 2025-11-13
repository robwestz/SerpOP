/**
 * Real-Time Service
 * WebSocket connection and event handling for real-time collaboration
 */

import type {
  WebSocketConfig,
  WebSocketMessage,
  UserPresence,
  CursorPosition,
  PresenceStatus,
  Operation,
} from '../types';

type EventCallback = (data: any) => void;

class RealtimeService {
  private ws: WebSocket | null = null;
  private config: WebSocketConfig;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private isConnecting = false;
  private isConnected = false;

  constructor(config: WebSocketConfig) {
    this.config = {
      reconnect: true,
      reconnectInterval: 3000,
      heartbeatInterval: 30000,
      ...config,
    };
  }

  connect(): void {
    if (this.isConnected || this.isConnecting) return;

    this.isConnecting = true;

    try {
      this.ws = new WebSocket(this.config.url);

      this.ws.onopen = () => {
        this.isConnecting = false;
        this.isConnected = true;
        this.emit('connected', {});
        this.startHeartbeat();
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.emit(message.type, message.payload);
        } catch (error) {
          console.error('Failed to parse message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', { error });
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.isConnecting = false;
        this.stopHeartbeat();
        this.emit('disconnected', {});

        if (this.config.reconnect) {
          this.scheduleReconnect();
        }
      };
    } catch (error) {
      this.isConnecting = false;
      console.error('Failed to connect:', error);
    }
  }

  disconnect(): void {
    this.config.reconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(type: string, payload: any): void {
    if (!this.isConnected || !this.ws) {
      console.warn('WebSocket not connected');
      return;
    }

    const message: WebSocketMessage = {
      type,
      payload,
      timestamp: new Date(),
    };

    this.ws.send(JSON.stringify(message));
  }

  on(event: string, callback: EventCallback): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: EventCallback): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }

  private emit(event: string, data: any): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.emit('reconnecting', {});
      this.connect();
    }, this.config.reconnectInterval);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();

    this.heartbeatTimer = setInterval(() => {
      this.send('heartbeat', { timestamp: Date.now() });
    }, this.config.heartbeatInterval!);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  // Presence methods
  updatePresence(status: PresenceStatus, cursorPosition?: CursorPosition): void {
    this.send('presence:update', { status, cursorPosition });
  }

  subscribeTPresence(roomId: string): void {
    this.send('presence:subscribe', { roomId });
  }

  unsubscribePresence(roomId: string): void {
    this.send('presence:unsubscribe', { roomId });
  }

  // Cursor methods
  updateCursor(position: CursorPosition): void {
    this.send('cursor:move', { position });
  }

  leaveCursor(): void {
    this.send('cursor:leave', {});
  }

  // Document collaboration methods
  sendOperation(documentId: string, operation: Operation): void {
    this.send('document:operation', { documentId, operation });
  }

  requestLock(documentId: string): void {
    this.send('document:lock', { documentId });
  }

  releaseLock(documentId: string): void {
    this.send('document:unlock', { documentId });
  }

  subscribeDocument(documentId: string): void {
    this.send('document:subscribe', { documentId });
  }

  unsubscribeDocument(documentId: string): void {
    this.send('document:unsubscribe', { documentId });
  }
}

let instance: RealtimeService | null = null;

export const getRealtimeService = (config?: WebSocketConfig): RealtimeService => {
  if (!instance && config) {
    instance = new RealtimeService(config);
  }
  if (!instance) {
    throw new Error('RealtimeService not initialized. Provide config on first call.');
  }
  return instance;
};

export default RealtimeService;
