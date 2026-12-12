import { RenderMode } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

describe('app.routes.server', () => {
  it('should define server routes', () => {
    expect(serverRoutes).toBeDefined();
    expect(Array.isArray(serverRoutes)).toBe(true);
  });

  it('should have a catch-all route', () => {
    expect(serverRoutes.length).toBeGreaterThan(0);
  });

  it('should contain all routes', () => {
    const hasWildcard = serverRoutes.some(route => route.path === '**');
    expect(hasWildcard).toBe(true);
  });

  it('prerenders the real routes', () => {
    const real = serverRoutes.filter((r) => r.path !== '**');
    // inicio, índice de proyectos, 3 casos, índice del blog y una por entrada publicada
    expect(real.length).toBeGreaterThanOrEqual(6);
    expect(real.map((r) => r.path)).toContain('blog');
    expect(real.every((r) => r.renderMode === RenderMode.Prerender)).toBeTrue();
  });

  it('serves the wildcard on demand with status 404, after the real routes', () => {
    const last = serverRoutes[serverRoutes.length - 1];
    expect(last.path).toBe('**');
    expect(last.renderMode).toBe(RenderMode.Server);
    expect((last as { status?: number }).status).toBe(404);
  });
});
