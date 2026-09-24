/** Layer definitions and dependency boundary enforcement. */

import { TsavaError, errorCodes } from './errors.ts';
import { LAYER_ORDER, type LayerName, type ModuleDescriptor } from './types.ts';

export const ALLOWED_LAYER_DEPENDENCIES: Readonly<Record<LayerName, readonly LayerName[]>> = {
  utils: [],
  core: ['utils'],
  domain: ['core', 'utils'],
  validation: ['domain', 'core', 'utils'],
  adapters: ['validation', 'domain', 'core', 'utils'],
};

/** A layer may never depend on itself or on a higher layer. */
export function isDependencyAllowed(from: LayerName, to: LayerName): boolean {
  return ALLOWED_LAYER_DEPENDENCIES[from].includes(to);
}

export function assertDependencyAllowed(from: LayerName, to: LayerName): void {
  if (!isDependencyAllowed(from, to)) {
    throw new TsavaError(
      errorCodes.LAYER_VIOLATION,
      `Layer '${from}' cannot depend on layer '${to}'`,
      { from, to, allowed: ALLOWED_LAYER_DEPENDENCIES[from] },
    );
  }
}

export function validateModuleDescriptor(descriptor: ModuleDescriptor): void {
  if (!LAYER_ORDER.includes(descriptor.layer)) {
    throw new TsavaError(errorCodes.INVALID_OPTION, `Unknown layer: ${descriptor.layer}`, {
      path: descriptor.path,
    });
  }
  for (const dep of descriptor.dependsOn) {
    assertDependencyAllowed(descriptor.layer, dep);
  }
}

/** Index of all first-milestone source modules with their layer assignment. */
