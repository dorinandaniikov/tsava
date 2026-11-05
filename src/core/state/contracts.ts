/** Lifecycle, transition, rule and atomic store contracts for state machines. */

import type { DocumentRecord, ValidationReport } from '../contracts/index.ts';
import type { ErrorCode } from '../errors/index.ts';

export const WORKFLOW_STATES = ['draft', 'parsed', 'validated', 'published', 'archived'] as const;
export type WorkflowState = (typeof WORKFLOW_STATES)[number];

export const TRANSITION_COMMANDS = ['parse', 'validate', 'publish', 'revise', 'archive'] as const;
export type TransitionCommand = (typeof TRANSITION_COMMANDS)[number];

/** Allowed source states for each command; the transition table is the single source of truth. */
export type TransitionTable = Readonly<Record<TransitionCommand, readonly WorkflowState[]>>;

export interface CorpusStateSnapshot {
  readonly id: string;
  readonly state: WorkflowState;
  /** Monotonic revision incremented exactly once per applied transition. */
  readonly version: number;
  readonly documents: readonly DocumentRecord[];
  readonly validationReport: ValidationReport | null;
  readonly updatedAt: string | null;
  /** Commands already applied, keyed by caller-supplied idempotency key. */
  readonly appliedCommands: Readonly<Record<string, AppliedCommand>>;
}

export interface AppliedCommand {
  readonly command: TransitionCommand;
  readonly version: number;
  readonly state: WorkflowState;
}

export interface TransitionRequest {
  readonly command: TransitionCommand;
  readonly expectedVersion?: number;
  readonly expectedState?: WorkflowState;
  /** Replaying an already applied key with the same command is a no-op. */
  readonly idempotencyKey?: string;
  readonly documents?: readonly DocumentRecord[];
  readonly validationReport?: ValidationReport | null;
  /** ISO-8601 timestamp used for monotonic ordering; defaults to current time. */
  readonly now?: string;
  readonly reason?: string;
}

export interface TransitionResult {
  readonly snapshot: CorpusStateSnapshot;
  readonly applied: boolean;
  readonly idempotent: boolean;
  readonly from: WorkflowState;
  readonly to: WorkflowState;
  readonly version: number;
}

/** Error details attached to STATE_CONFLICT and PRECONDITION_FAILED failures. */
