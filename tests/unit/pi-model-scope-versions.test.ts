/**
 * pi renamed its model-scope resolver: newer versions export only
 * `resolveModelScopeWithDiagnostics`, older ones only `resolveModelScope`.
 * The shim must resolve `enabledModels` patterns with either.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SHIM = join(process.cwd(), '.pi/extensions/smart-router/pi-model-scope.ts');
const PI = '@earendil-works/pi-coding-agent';

const model = (provider: string, id: string) => ({ provider, id, name: id });
const SONNET = model('anthropic', 'claude-sonnet-5-5');
const HAIKU = model('anthropic', 'claude-haiku-5-5');
const KIMI = model('openrouter', 'moonshotai/kimi-k2.6');
const registry = { getAvailable: () => [SONNET, HAIKU, KIMI] } as never;

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetModules();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.doUnmock(PI);
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const loadShim = () => import(pathToFileURL(SHIM).href);

describe("pi's public export", () => {
  it('the installed pi resolves patterns against the registry', async () => {
    const { resolveModelScope } = await loadShim();
    const scoped = await resolveModelScope(['anthropic/claude-*:high'], registry);
    expect(scoped).toEqual([
      { model: SONNET, thinkingLevel: 'high' },
      { model: HAIKU, thinkingLevel: 'high' },
    ]);
  });

  it('newer pi: uses resolveModelScopeWithDiagnostics; pi reports its warnings', async () => {
    const withDiagnostics = vi.fn(async () => ({
      scopedModels: [{ model: KIMI }],
      diagnostics: [{ type: 'warning', code: 'no-match', message: 'No models match pattern "nope"' }],
    }));
    vi.doMock(PI, () => ({ resolveModelScope: undefined, resolveModelScopeWithDiagnostics: withDiagnostics }));
    const { resolveModelScope } = await loadShim();
    expect(await resolveModelScope(['kimi', 'nope'], registry)).toEqual([{ model: KIMI }]);
    expect(withDiagnostics).toHaveBeenCalledWith(['kimi', 'nope'], registry);
    expect(warn).not.toHaveBeenCalled();
  });

  it('older pi: uses resolveModelScope', async () => {
    const legacy = vi.fn(async () => [{ model: HAIKU }]);
    vi.doMock(PI, () => ({ resolveModelScope: legacy, resolveModelScopeWithDiagnostics: undefined }));
    const { resolveModelScope } = await loadShim();
    expect(await resolveModelScope(['haiku'], registry)).toEqual([{ model: HAIKU }]);
    expect(legacy).toHaveBeenCalledWith(['haiku'], registry);
  });
});

describe('resolver found on disk, when the package cannot be imported', () => {
  let home: string;

  /** An installed extension whose only pi is a stub with the given resolver source. */
  async function loadInstalledShim(resolverSource: string) {
    const modules = join(home, '.pi/agent/npm/node_modules');
    const extension = join(modules, 'pi-smart-router/.pi/extensions/smart-router');
    mkdirSync(join(modules, PI, 'dist/core'), { recursive: true });
    mkdirSync(extension, { recursive: true });
    writeFileSync(join(modules, PI, 'dist/core/model-resolver.js'), resolverSource);
    // The test runner finds the repo's own pi from any directory, so the copy
    // imports a package that does not exist.
    const source = readFileSync(SHIM, 'utf8');
    expect(source).toContain(`import('${PI}')`);
    writeFileSync(
      join(extension, 'pi-model-scope.ts'),
      source.replace(`import('${PI}')`, "import('@earendil-works/not-installed')"),
    );
    vi.stubEnv('HOME', home);
    return import(pathToFileURL(join(extension, 'pi-model-scope.ts')).href);
  }

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'pi-scope-versions-'));
  });
  afterEach(() => rmSync(home, { recursive: true, force: true }));

  it('newer pi: unwraps the scoped models', async () => {
    const { resolveModelScope } = await loadInstalledShim(
      `export async function resolveModelScopeWithDiagnostics(patterns, runtime) {
         return { scopedModels: runtime.getAvailable().slice(0, 1).map((model) => ({ model })), diagnostics: [] };
       }`,
    );
    expect(await resolveModelScope(['x'], registry)).toEqual([{ model: SONNET }]);
  });

  it('neither resolver: says what is missing', async () => {
    const { resolveModelScope } = await loadInstalledShim('export const other = 1;');
    await expect(resolveModelScope(['x'], registry)).rejects.toThrow(/no model scope resolver/i);
  });
});
