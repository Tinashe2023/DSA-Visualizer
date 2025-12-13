import { Request, Response } from 'express';

/**
 * Scoring Controller
 * Handles score submission and leaderboard management
 */

export const submitScore = async (req: Request, res: Response) => {
    // TODO: Submit and calculate score
    res.status(501).json({ message: 'Submit score endpoint - To be implemented' });
};

export const getLeaderboard = async (req: Request, res: Response) => {
    // TODO: Get leaderboard for a room
    res.status(501).json({ message: 'Get leaderboard endpoint - To be implemented' });
};

export const getPlayerScore = async (req: Request, res: Response) => {
    // TODO: Get individual player score
    res.status(501).json({ message: 'Get player score endpoint - To be implemented' });
};
