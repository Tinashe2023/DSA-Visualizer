/**
 * Room Types
 */

export type RoomStatus = 'waiting' | 'active' | 'completed';

export interface Room {
    id: string;
    code: string;
    teacherId: string;
    moduleId: string;
    name: string;
    maxPlayers: number;
    timeLimit?: number;
    status: RoomStatus;
    config?: any;
    createdAt: Date;
    startedAt?: Date;
    endedAt?: Date;
}

export interface RoomPlayer {
    id: string;
    roomId: string;
    playerId: string;
    playerName: string;
    joinedAt: Date;
}

export interface CreateRoomData {
    moduleId: string;
    name: string;
    maxPlayers?: number;
    timeLimit?: number;
    config?: any;
}

export interface JoinRoomData {
    code: string;
}
