import {describe, expect, test} from 'bun:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {
  DashboardOverviewSkeleton, TableDirectorySkeleton, CardGridSkeleton,
  SettingsFormSkeleton, SplitStudioSkeleton, InlineRowsSkeleton, WorkspaceShellSkeleton,
} from '../../components/ui/dashboard-skeletons';

describe('workspace loading layouts', () => {
  for (const Component of [DashboardOverviewSkeleton, TableDirectorySkeleton, CardGridSkeleton, SettingsFormSkeleton, SplitStudioSkeleton, InlineRowsSkeleton]) {
    test(Component.name + ' exposes a loading status and hides decorative shapes', () => {
      const html = renderToStaticMarkup(createElement(Component));
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-busy="true"');
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('motion-reduce:animate-none');
    });
  }
  test('selects the invoice and settings layouts during workspace loading', () => {
    expect(renderToStaticMarkup(createElement(WorkspaceShellSkeleton, {pathname:'/dashboard/create'}))).toContain('Loading invoice editor');
    expect(renderToStaticMarkup(createElement(WorkspaceShellSkeleton, {pathname:'/dashboard/settings'}))).toContain('Loading settings');
  });
});
