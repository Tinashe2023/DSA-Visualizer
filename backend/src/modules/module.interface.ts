/**
 * Module Interface
 * Standard interface that all game modules must implement
 */

export interface ModuleMetadata {
    id: string;
    name: string;
    description: string;
    category: string;
    icon: string;
    version: string;
}

export interface ModuleConfig {
    // Module-specific configuration schema
    [key: string]: any;
}

export interface ValidationResult {
    isValid: boolean;
    score: number;
    message: string;
    details?: any;
}

export interface ModuleValidator {
    validate(userSolution: any, expectedSolution: any, config: ModuleConfig): Promise<ValidationResult>;
}

export interface ModuleScorer {
    calculateScore(validationResult: ValidationResult, timeSpent: number, hintsUsed: number): number;
}

export interface GameModule {
    metadata: ModuleMetadata;
    validator: ModuleValidator;
    scorer: ModuleScorer;
    configSchema: any; // JSON Schema for configuration
}
