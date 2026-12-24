import type {SkillPackageFiles} from '../../shared/skillPackageFiles';
export type SkillTemplateKind =
  | "requirements"
  | "prd"
  | "prototype"
  | "prd_review";

export type SkillTemplate = {
  packageFiles?:SkillPackageFiles;
  packageFilesDerived?:boolean;
  officialUpdate?:{origin:string;version:string;latestVersion:string;customized:boolean;updateAvailable:boolean;canRollback:boolean;digest:string};
  id: string;
  projectId: string | null;
  kind: SkillTemplateKind;
  name: string;
  description: string;
  content: string;
  isBuiltin: number;
  isDefault: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  revision?: number;
};

export const SKILL_KIND_LABELS: Record<SkillTemplateKind, string> = {
  requirements: "需求分析",
  prd: "PRD",
  prototype: "原型",
  prd_review: "需求评审",
};
