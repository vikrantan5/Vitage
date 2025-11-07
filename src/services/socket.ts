import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

class SocketService {
  private socket: Socket | null = null;

  connect(token: string): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      auth: {
        token
      },
      transports: ['websocket', 'polling']
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  // Room methods
  joinRoom(roomToken: string): void {
    this.socket?.emit('joinRoom', { roomToken });
  }

  leaveRoom(): void {
    this.socket?.emit('leaveRoom');
  }

  // Chat methods
  sendMessage(content: string): void {
    this.socket?.emit('chatMessage', { content });
  }

  // Shared notes methods
  updateSharedNote(content: string, operations?: any): void {
    this.socket?.emit('sharedNoteUpdate', { content, operations });
  }

  // WebRTC signaling
  sendSignal(to: string, signal: any, type: string): void {
    this.socket?.emit('signal', { to, signal, type });
  }

  // Screen sharing
  startScreenShare(): void {
    this.socket?.emit('screenShareStart');
  }

  stopScreenShare(): void {
    this.socket?.emit('screenShareStop');
  }

  // Timer methods
  updateTimer(action: string, timeRemaining?: number): void {
    this.socket?.emit('timerUpdate', { action, timeRemaining });
  }

  // Interview control
  endInterview(): void {
    this.socket?.emit('endInterview');
  }

  // Event listeners
  onRoomJoined(callback: (data: any) => void): void {
    this.socket?.on('roomJoined', callback);
  }

  onUserJoined(callback: (data: any) => void): void {
    this.socket?.on('userJoined', callback);
  }

  onUserLeft(callback: (data: any) => void): void {
    this.socket?.on('userLeft', callback);
  }

  onChatMessage(callback: (data: any) => void): void {
    this.socket?.on('chatMessage', callback);
  }

  onSharedNoteUpdate(callback: (data: any) => void): void {
    this.socket?.on('sharedNoteUpdate', callback);
  }

  onSignal(callback: (data: any) => void): void {
    this.socket?.on('signal', callback);
  }

  onScreenShareStart(callback: (data: any) => void): void {
    this.socket?.on('screenShareStart', callback);
  }

  onScreenShareStop(callback: (data: any) => void): void {
    this.socket?.on('screenShareStop', callback);
  }

  onTimerUpdate(callback: (data: any) => void): void {
    this.socket?.on('timerUpdate', callback);
  }

  onInterviewEnded(callback: (data: any) => void): void {
    this.socket?.on('interviewEnded', callback);
  }

  // Remove listeners
  off(event: string, callback?: any): void {
    this.socket?.off(event, callback);
  }
}

export const socketService = new SocketService();