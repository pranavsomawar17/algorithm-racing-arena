import { io } from 'socket.io-client';
import { isDemoMode } from '../demo/demoConfig';
import { emitDemoWithAck, getDemoSocket } from '../demo/demoStore';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socketInstance = null;
let currentToken = null;
let connectionStatus = 'disconnected';
const statusListeners = new Set();

function notifyStatus(status) {
  connectionStatus = status;
  for (const listener of statusListeners) {
    listener(status);
  }
}

export function subscribeSocketStatus(listener) {
  statusListeners.add(listener);
  listener(isDemoMode() ? 'connected' : connectionStatus);
  return () => statusListeners.delete(listener);
}

export function getSocket(token) {
  if (isDemoMode()) {
    notifyStatus('connected');
    return getDemoSocket();
  }

  const resolvedToken = token || localStorage.getItem('arena_token');
  if (!resolvedToken) return null;

  if (socketInstance && currentToken === resolvedToken) {
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
  }

  currentToken = resolvedToken;
  notifyStatus('connecting');

  socketInstance = io(SOCKET_URL, {
    auth: { token: resolvedToken },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 800,
    reconnectionDelayMax: 4000,
    transports: ['websocket', 'polling'],
  });

  socketInstance.on('connect', () => notifyStatus('connected'));
  socketInstance.on('disconnect', () => notifyStatus('disconnected'));
  socketInstance.io.on('reconnect_attempt', () => notifyStatus('reconnecting'));
  socketInstance.io.on('reconnect', () => notifyStatus('connected'));
  socketInstance.on('connect_error', () => notifyStatus('disconnected'));

  return socketInstance;
}

export function disconnectSocket() {
  if (isDemoMode()) {
    notifyStatus('disconnected');
    return;
  }
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    currentToken = null;
  }
  notifyStatus('disconnected');
}

export function emitWithAck(socket, event, payload, timeoutMs = 12000) {
  if (isDemoMode()) {
    return emitDemoWithAck(event, payload);
  }

  return new Promise((resolve, reject) => {
    if (!socket) {
      reject(new Error('Real-time socket not initialized'));
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`Socket request timed out (${event})`));
      }
    }, timeoutMs);

    socket.emit(event, payload, (response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!response || response.ok === false) {
        reject(new Error(response?.message || 'Socket action failed'));
      } else {
        resolve(response);
      }
    });
  });
}
