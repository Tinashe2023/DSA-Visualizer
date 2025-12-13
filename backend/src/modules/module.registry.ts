import { GameModule } from './module.interface';

/**
 * Module Registry
 * Manages registration and retrieval of game modules
 */

class ModuleRegistry {
    private modules: Map<string, GameModule> = new Map();

    register(module: GameModule): void {
        if (this.modules.has(module.metadata.id)) {
            throw new Error(`Module ${module.metadata.id} is already registered`);
        }
        this.modules.set(module.metadata.id, module);
        console.log(`✅ Registered module: ${module.metadata.name} (${module.metadata.id})`);
    }

    get(moduleId: string): GameModule | undefined {
        return this.modules.get(moduleId);
    }

    getAll(): GameModule[] {
        return Array.from(this.modules.values());
    }

    getAllMetadata() {
        return Array.from(this.modules.values()).map(m => m.metadata);
    }

    has(moduleId: string): boolean {
        return this.modules.has(moduleId);
    }
}

export const moduleRegistry = new ModuleRegistry();
