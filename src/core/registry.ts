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
export const MODULE_REGISTRY: readonly ModuleDescriptor[] = [
  {
    id: 'core/errors',
    layer: 'core',
    path: 'src/core/errors.ts',
    description: 'Canonical TsavaError type and error codes shared by all layers.',
    dependsOn: [],
  },
  {
    id: 'core/types',
    layer: 'core',
    path: 'src/core/types.ts',
    description: 'Shared contracts for documents, modules, validation and inventory.',
    dependsOn: [],
  },
  {
    id: 'core/registry',
    layer: 'core',
    path: 'src/core/registry.ts',
    description: 'Layer order, dependency boundary rules and module registry.',
    dependsOn: [],
  },
  {
    id: 'core/parser',
    layer: 'core',
    path: 'src/core/parser.ts',
    description: 'Pure Markdown corpus parser producing typed DocumentRecord objects.',
    dependsOn: ['utils'],
  },
  {
    id: 'utils/text',
    layer: 'utils',
    path: 'src/utils/text.ts',
    description: 'Line ending normalization, metadata field extraction and text helpers.',
    dependsOn: [],
  },
  {
    id: 'utils/paths',
    layer: 'utils',
    path: 'src/utils/paths.ts',
    description: 'Corpus module id pattern, comparison and path validation.',
    dependsOn: [],
  },
  {
    id: 'utils/digest',
    layer: 'utils',
    path: 'src/utils/digest.ts',
    description: 'Deterministic SHA-256 content digests.',
    dependsOn: [],
  },
  {
    id: 'domain/corpus',
    layer: 'domain',
    path: 'src/domain/corpus.ts',
    description: 'In-memory corpus operations: aggregation, search and inventory summary.',
    dependsOn: ['core', 'utils'],
  },
  {
    id: 'validation/document',
    layer: 'validation',
    path: 'src/validation/document.ts',
    description: 'Document-level boundary checks and validation reports.',
    dependsOn: ['core', 'utils'],
  },
  {
    id: 'adapters/file-corpus',
    layer: 'adapters',
    path: 'src/adapters/file-corpus.ts',
    description: 'Filesystem adapter loading corpus modules from a root directory.',
    dependsOn: ['core', 'domain', 'validation', 'utils'],
  },
];

export function listRegistryByLayer(layer: LayerName): readonly ModuleDescriptor[] {
  return MODULE_REGISTRY.filter((entry) => entry.layer === layer);
}

export function getModuleDescriptor(id: string): ModuleDescriptor | undefined {
  return MODULE_REGISTRY.find((entry) => entry.id === id);
}
