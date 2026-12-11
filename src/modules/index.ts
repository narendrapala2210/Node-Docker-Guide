import type { FeatureModule } from '../types';

/**
 * Modular Monolith feature module registry.
 * Add domain modules under `src/modules/<feature>/` and register them here.
 */
export const featureModules: readonly FeatureModule[] = [];
