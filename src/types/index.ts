export interface User {
  id: string;
  name: string;
  email: string;
  role: 'interviewer' | 'interviewee' | 'admin';
}

export interface Interview {
  id: string;
  title: string;
  instructions?: string;
  scheduledAt: string;
  durationMinutes: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  startedAt?: string;
  endedAt?: string;
  interviewer: User;
  interviewee: User;
  isInterviewer: boolean;
  roomToken?: string;
}

export interface Message {
  id: string;
  content: string;
  sender: {
    id: string;
    name: string;
  };
  createdAt: string;
}

export interface CodeRun {
  id: string;
  language: string;
  sourceCode: string;
  stdin?: string;
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  executionTime?: number;
  memoryUsage?: number;
  status: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface RoomData {
  roomId: string;
  roomToken: string;
  interview: Interview;
  participant: User & { isInterviewer: boolean };
  webrtcConfig: {
    iceServers: RTCIceServer[];
  };
}