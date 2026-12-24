import {SkillTemplatesPanel} from './SkillTemplatesPanel';
import type {StyleTokens} from '../styleTokenSchema';
export type UserStyleTemplate = {
  id: string;
  name: string;
  summary: string;
  suitedFor: string;
  tokens: StyleTokens;
  extraCode: string;
  prompt: string;
  createdAt: string;
  updatedAt: string;
  revision?: number;
};

/** Old styles URLs resolve to the single Skill manager. */
export function StylesPanel(props:{canEdit:boolean;onView:()=>void}){return <SkillTemplatesPanel {...props}/>;}
