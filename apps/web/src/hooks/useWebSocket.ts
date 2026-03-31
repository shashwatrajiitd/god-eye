import { useEffect, useRef, useCallback, useState } from 'react';
import type { ClientMessage, ServerMessage } from '@pigeons-eye/geo-types';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:4001';
const RECONNECT_BASE = 1000;
const RECONNECT_MAX = 30000;
const HEARTBEAT_INTERVAL = 25000;

type MessageHandler = (msg: ServerMessage) => void;

interface WebSocketState {
  connected: boolean;
  subscribe: (topics: string[]) => void;
  unsubscribe: (topics: string[]) => void;
  onMessage: (handler: MessageHandler) => () => void;
}

export function useWebSocket(): WebSocketState {
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef<Set<MessageHandler>>(new Set());
  const subscribedTopicsRef = useRef<Set<string>>(new Set());
  const reconnectAttemptRef = useRef(0);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const [connected, setConnected] = useState(false);

  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      reconnectAttemptRef.current = 0;

      // Re-subscribe to previously subscribed topics
      if (subscribedTopicsRef.current.size > 0) {
        send({ type: 'subscribe', topics: Array.from(subscribedTopicsRef.current) });
      }

      // Start heartbeat
      heartbeatRef.current = setInterval(() => {
        send({ type: 'ping' });
      }, HEARTBEAT_INTERVAL);
    };

    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        handlersRef.current.forEach((handler) => handler(msg));
      } catch {
        // ignore malformed messages
      }
    };

    ws.onclose = () => {
      setConnected(false);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);

      // Exponential backoff reconnect
      const delay = Math.min(
        RECONNECT_BASE * Math.pow(2, reconnectAttemptRef.current),
        RECONNECT_MAX
      );
      reconnectAttemptRef.current++;
      reconnectTimeoutRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [send]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const subscribe = useCallback(
    (topics: string[]) => {
      topics.forEach((t) => subscribedTopicsRef.current.add(t));
      send({ type: 'subscribe', topics });
    },
    [send]
  );

  const unsubscribe = useCallback(
    (topics: string[]) => {
      topics.forEach((t) => subscribedTopicsRef.current.delete(t));
      send({ type: 'unsubscribe', topics });
    },
    [send]
  );

  const onMessage = useCallback((handler: MessageHandler) => {
    handlersRef.current.add(handler);
    return () => {
      handlersRef.current.delete(handler);
    };
  }, []);

  return { connected, subscribe, unsubscribe, onMessage };
}
