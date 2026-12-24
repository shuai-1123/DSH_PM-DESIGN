export type ProjectNavigationGuard = (
  targetProjectId: string | null,
) => boolean | Promise<boolean>;

const guards = new Set<ProjectNavigationGuard>();

/** 注册当前页面离开项目之前必须完成的异步工作（例如保存 PRD 草稿）。 */
export function registerProjectNavigationGuard(
  guard: ProjectNavigationGuard,
): () => void {
  guards.add(guard);
  return () => guards.delete(guard);
}

/** 所有页面守卫都放行后，顶部项目 Tab 才真正导航。 */
export async function allowProjectNavigation(
  targetProjectId: string | null,
): Promise<boolean> {
  for (const guard of Array.from(guards)) {
    try {
      if (!(await guard(targetProjectId))) return false;
    } catch {
      return false;
    }
  }
  return true;
}
