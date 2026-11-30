import { io, Socket } from 'socket.io-client';

function resolveSocketUrl(): string {
  const apiBase = process.env.REACT_APP_SOCKET_URL || process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';
  let url = apiBase.replace(/\/api\/?$/, '');
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1' && url.includes('localhost')) {
      url = url.replace('localhost', host);
    }
  }
  return url;
}

const SOCKET_URL = resolveSocketUrl();

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socket;
}

export function joinRideRoom(rideId: string) {
  if (!rideId) return;
  const s = getSocket();
  s.emit('join-ride', rideId);
}

export function joinUserRoom(userId: string) {
  if (!userId) return;
  const s = getSocket();
  s.emit('join-user', userId);
}

export function joinDriverRoom(driverId: string) {
  if (!driverId) return;
  const s = getSocket();
  s.emit('join-driver', driverId);
}
