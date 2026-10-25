/** Layer and module descriptor contracts. */

export const LAYER_ORDER = ['utils', 'core', 'domain', 'validation', 'adapters'] as const;

export type LayerName = (typeof LAYER_ORDER)[number];

export interface ModuleDescriptor {
  id: string;
  layer: LayerName;
  path: string;
  description: string;
  dependsOn: readonly LayerName[];
}

export interface PipelineStageContext {
  stage: string;
  index: number;
}
