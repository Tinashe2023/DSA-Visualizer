/**
 * Game and Module Types
 */

export interface ModuleMetadata {
    id: string;
    name: string;
    description: string;
    category: string;
    icon: string;
    version: string;
}

export interface ValidationResult {
    isValid: boolean;
    score: number;
    message: string;
    details?: any;
}

export interface Score {
    id: string;
    roomId: string;
    playerId: string;
    moduleId: string;
    baseScore: number;
    timePenalty: number;
    hintPenalty: number;
    accuracyBonus: number;
    finalScore: number;
    timeSpent: number;
    hintsUsed: number;
    createdAt: Date;
}

export interface LeaderboardEntry {
    rank: number;
    playerId: string;
    playerName: string;
    score: number;
    timeSpent: number;
}
