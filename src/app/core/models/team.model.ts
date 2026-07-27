import { ServiceDomain } from './enums';

/** Mirrors backend `Team` entity — contract §4. */
export interface Team {
  id: string;
  name: string;
  service: ServiceDomain;
}

export interface CreateTeamRequest {
  name: string;
  service: ServiceDomain;
}

export type UpdateTeamRequest = Partial<CreateTeamRequest>;
