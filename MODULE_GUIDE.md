# EduForge Module Development Guide

## Overview
This guide explains how to create new game modules for the EduForge platform using the plugin architecture.

## Module Structure

Each module consists of two parts:
1. **Frontend Module** - The game UI and user interaction
2. **Backend Module** - Validation logic and scoring

## Creating a New Module

### Step 1: Frontend Module

Create a new folder in `frontend/src/modules/your-module-name/`:

```
your-module-name/
├── index.ts              # Module entry point
├── metadata.ts           # Module metadata
├── GameComponent.tsx     # Main game UI
├── config.ts             # Configuration schema
└── types.ts              # Module-specific types
```

#### metadata.ts
```typescript
import { ModuleMetadata } from '@/types/game.types';

export const metadata: ModuleMetadata = {
  id: 'your-module-id',
  name: 'Your Module Name',
  description: 'Description of your module',
  category: 'Computer Science', // or other category
  icon: 'IconName',
  version: '1.0.0'
};
```

#### GameComponent.tsx
```typescript
import React from 'react';

interface GameComponentProps {
  config: any;
  onSubmit: (solution: any) => void;
}

export const GameComponent: React.FC<GameComponentProps> = ({ config, onSubmit }) => {
  // Your game UI logic here
  
  return (
    <div>
      {/* Your game UI */}
    </div>
  );
};
```

#### index.ts
```typescript
import { metadata } from './metadata';
import { GameComponent } from './GameComponent';

export const YourModule = {
  metadata,
  component: GameComponent
};
```

### Step 2: Backend Module

Create validator in `backend/src/validation/validators/your-module.validator.ts`:

```typescript
import { ModuleValidator, ValidationResult, ModuleConfig } from '../../modules/module.interface';

export class YourModuleValidator implements ModuleValidator {
  async validate(
    userSolution: any,
    expectedSolution: any,
    config: ModuleConfig
  ): Promise<ValidationResult> {
    // Your validation logic here
    
    return {
      isValid: true,
      score: 100,
      message: 'Correct!',
      details: {}
    };
  }
}
```

Create scorer in `backend/src/scoring/your-module.scorer.ts`:

```typescript
import { ModuleScorer, ValidationResult } from '../modules/module.interface';

export class YourModuleScorer implements ModuleScorer {
  calculateScore(
    validationResult: ValidationResult,
    timeSpent: number,
    hintsUsed: number
  ): number {
    const baseScore = validationResult.score;
    const timePenalty = Math.floor(timeSpent / 10); // 1 point per 10 seconds
    const hintPenalty = hintsUsed * 5; // 5 points per hint
    
    return Math.max(0, baseScore - timePenalty - hintPenalty);
  }
}
```

### Step 3: Register Module

In `backend/src/modules/module.loader.ts`:

```typescript
import { moduleRegistry } from './module.registry';
import { YourModuleValidator } from '../validation/validators/your-module.validator';
import { YourModuleScorer } from '../scoring/your-module.scorer';

// Register your module
moduleRegistry.register({
  metadata: {
    id: 'your-module-id',
    name: 'Your Module Name',
    description: 'Description',
    category: 'Computer Science',
    icon: 'IconName',
    version: '1.0.0'
  },
  validator: new YourModuleValidator(),
  scorer: new YourModuleScorer(),
  configSchema: {} // JSON Schema for configuration
});
```

## Module Categories

- **Computer Science & Engineering**: DSA, Algorithms, OS, Networks
- **Electrical & Electronics**: Circuits, Logic Gates, Signals
- **Mechanical Engineering**: Thermodynamics, Mechanics
- **Civil Engineering**: Structures, Surveying
- **Chemistry/Pharmacy**: Molecules, Reactions, Drugs
- **Medical/Nursing**: Triage, Dosage, Emergency Response
- **Law**: Legal Scenarios, Case Analysis
- **Business & Management**: Strategy, Accounting, Supply Chain
- **Mathematics**: Geometry, Algebra, Calculus
- **Humanities**: Grammar, History, Psychology

## Example: DSA Module

See `frontend/src/modules/dsa/` and `backend/src/validation/validators/dsa.validator.ts` for a complete example.

## Testing Your Module

1. **Frontend**: Run `npm run dev` in frontend folder
2. **Backend**: Run `npm run dev` in backend folder
3. **Test validation**: Submit a solution and check the response
4. **Test scoring**: Verify score calculation is correct

## Best Practices

1. **Validation**: Always validate on the server, never trust client
2. **Scoring**: Use consistent scoring formula across modules
3. **UI**: Keep game UI intuitive and responsive
4. **Types**: Define clear TypeScript types for your module
5. **Config**: Use JSON Schema for configuration validation
6. **Error Handling**: Provide clear error messages to users
7. **Performance**: Optimize for real-time multiplayer scenarios

## Module Interface

All modules must implement the `GameModule` interface:

```typescript
interface GameModule {
  metadata: ModuleMetadata;
  validator: ModuleValidator;
  scorer: ModuleScorer;
  configSchema: any;
}
```

## Need Help?

Check the `_template` folder for a complete module template with all necessary files.
