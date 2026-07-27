import { ExecutionStatus, ExecutionTrigger, ExecutionType, ServiceDomain } from './enums';

/** Mirrors backend `Execution` entity (HC/BK) — contract §4. */
export interface Execution {
  id: string;
  type: ExecutionType;
  service: ServiceDomain;
  equipment: string;
  status: ExecutionStatus;
  trigger: ExecutionTrigger;
  startedAt: string | null;
  finishedAt: string | null;
  triggeredById: string | null;
  justification: string | null;
  result: string | null;
}
