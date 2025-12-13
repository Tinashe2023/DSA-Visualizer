import { Request, Response } from 'express';

/**
 * Validation Controller
 * Handles game solution validation requests
 */

export const validateSolution = async (req: Request, res: Response) => {
    // TODO: Validate user solution using module validator
    // Extract moduleId, userSolution, expectedSolution from request
    // Get module from registry
    // Call module validator
    // Return validation result
    res.status(501).json({ message: 'Validate solution endpoint - To be implemented' });
};

export const getModuleConfig = async (req: Request, res: Response) => {
    // TODO: Get module configuration schema
    res.status(501).json({ message: 'Get module config endpoint - To be implemented' });
};
