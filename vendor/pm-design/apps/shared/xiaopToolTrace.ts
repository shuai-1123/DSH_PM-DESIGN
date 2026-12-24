export type XiaopToolTrace = {
  id: string;
  name: string;
  description: string;
  status: 'running' | 'done' | 'error' | 'stopped';
  message?: string;
};

const names: Record<string, string> = {
  present_document: '整理文档草稿', read_document: '读取文档',
  write_document: '保存文档', create_project: '创建需求',
  web_search: '检索公开资料', read_web: '阅读网页', query_pm_data: '查询 PM Design 数据',
};

// Describe only allowlisted metadata; never include document bodies or raw arguments.
export function describeXiaopTool(name: string, args: Record<string, unknown> = {}): string {
  const types: Record<string, string> = {requirements:'需求分析', prd:'PRD', prototype:'原型', prd_review:'需求评审'};
  const type = typeof args.type === 'string' ? types[args.type] : '';
  if (name === 'query_pm_data') {
    const resources: Record<string, string> = {projects:'需求列表', document:'需求文档', users:'需求成员'};
    return `查询${resources[String(args.resource)] || 'PM Design 数据'}${type ? ` · ${type}` : ''}`;
  }
  return `${names[name] || '处理请求'}${type && ['present_document','read_document','write_document'].includes(name) ? ` · ${type}` : ''}`;
}
