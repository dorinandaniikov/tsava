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
export interface StateConflictDetails {
  readonly id: string;
  readonly command: TransitionCommand;
  readonly currentState: WorkflowState;
  readonly currentVersion: number;
  readonly expectedVersion?: number;
  readonly expectedState?: WorkflowState;
  readonly reason: string;
  readonly ruleId?: RuleId;
}

/** Centralized rule identifiers used for classification and diagnostics. */
export const RULE_IDS = [
  'IDEMPOTENCY_KEY_REUSE',
  'EXPECTED_VERSION',
  'EXPECTED_STATE',
  'ALLOWED_SOURCE_STATE',
  'PAYLOAD_DOCUMENTS_REQUIRED',
  'NO_DUPLICATE_DOCUMENTS',
  'DOCUMENT_SCHEMA',
  'VALIDATION_REPORT_REQUIRED',
  'VALIDATION_REPORT_PASSED',
  'MONOTONIC_TIMESTAMP',
  'REASON_REQUIRED',
  'STALE_REPORT_ON_REVISE',
] as const;
export type RuleId = (typeof RULE_IDS)[number];

export interface RuleViolation {
  readonly ruleId: RuleId;
  readonly code: ErrorCode;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

export interface RuleEvaluationContext {
  readonly id: string;
  readonly command: TransitionCommand;
  readonly request: TransitionRequest;
  readonly snapshot: CorpusStateSnapshot;
  readonly target: WorkflowState;
  readonly changed: boolean;
  readonly now: string;
}

export interface RuleOutcome {
  readonly violations: readonly RuleViolation[];
}

/** Pure evaluator: no mutations, no throws; returns violations for the caller to classify. */
export type StateRule = (context: RuleEvaluationContext) => RuleOutcome;

export interface StateStore {
  /** Return a defensive copy of the stored snapshot, or undefined when unknown. */
  read(id: string): Promise<CorpusStateSnapshot | undefined>;
  /** Atomically install next only when the stored version equals expectedVersion. */
  commit(expectedVersion: number, next: CorpusStateSnapshot): Promise<CorpusStateSnapshot>;
  /** Initialize a new snapshot only when no snapshot exists for the id. */
  create(initial: CorpusStateSnapshot): Promise<CorpusStateSnapshot>;
  /** Replace the stored snapshot unconditionally; intended for administrator repair. */
  reset(next: CorpusStateSnapshot): Promise<CorpusStateSnapshot>;
}

export function isWorkflowState(value: unknown): value is WorkflowState {
  return typeof value === 'string' && (WORKFLOW_STATES as readonly string[]).includes(value);
}

export function isTransitionCommand(value: unknown): value is TransitionCommand {
  return typeof value === 'string' && (TRANSITION_COMMANDS as readonly string[]).includes(value);
}

export function createInitialSnapshot(id: string): CorpusStateSnapshot {
  return {
    id,
    state: 'draft',
    version: 0,
    documents: [],
    validationReport: null,
    updatedAt: null,
    appliedCommands: {},
  };
}
