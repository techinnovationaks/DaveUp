import { z } from "zod";

/** Kinds of organization. The type only sets the default words used in setup. */
export const ORG_TYPES = ["church", "campus", "mentorship", "apprenticeship"] as const;
export type OrgType = (typeof ORG_TYPES)[number];

export interface OrgWords {
  leader: string;
  discipler: string;
  disciple: string;
  department: string;
  cell: string;
}

export const ORG_TYPE_INFO: Record<OrgType, { title: string; words: OrgWords }> = {
  church: { title: "Church", words: { leader: "Leader", discipler: "Discipler", disciple: "Disciple", department: "Department", cell: "Cell" } },
  campus: { title: "Campus fellowship", words: { leader: "Leader", discipler: "Mentor", disciple: "Member", department: "Unit", cell: "Squad" } },
  mentorship: { title: "Mentorship or coaching", words: { leader: "Director", discipler: "Coach", disciple: "Mentee", department: "Program", cell: "Cohort" } },
  apprenticeship: { title: "Apprenticeship or training", words: { leader: "Director", discipler: "Master", disciple: "Apprentice", department: "Track", cell: "Group" } },
};

/** "Departments", "Units"... */
export const plural = (w: string) => (/[^aeiou]y$/i.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);

const StructureName = z.string().trim().min(1).max(60);

/** Departments and cells added in one go during setup (typed in or from a spreadsheet). */
export const SetupStructureSchema = z
  .object({
    departments: z.array(StructureName).max(100).default([]),
    cells: z.array(StructureName).max(100).default([]),
  })
  .refine((v) => v.departments.length + v.cells.length > 0, "Add at least one department or cell");

export const DepartmentSchema = z.object({ name: StructureName });

export const OrgProfileSchema = z.object({
  name: z.string().trim().min(3).max(120),
  city: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  orgType: z.enum(ORG_TYPES),
});

/** Rename an organization (its administrators, or DaveUp staff). */
export const OrgRenameSchema = z.object({ name: z.string().trim().min(3, "The name needs at least 3 characters").max(120) });

export interface DepartmentDto {
  id: string;
  name: string;
  members: number;
}

export type SetupStepKey = "profile" | "plan" | "admins" | "structure" | "content" | "disciplers" | "invite";

export interface SetupStepDto {
  key: SetupStepKey;
  done: boolean;
  optional: boolean;
  minutes: number;
  /** What is there now, e.g. "Standard active" or "1 of 2 administrators". */
  status: string;
}

export interface OrgSetupDto {
  orgType: OrgType;
  name: string;
  city: string;
  email: string | null;
  plan: string;
  joinCode: string;
  steps: SetupStepDto[];
  departments: DepartmentDto[];
  cells: number;
}
