import { isDynamicPattern } from 'globster';
import type { Args } from '../../types/args.ts';
import type { IsPluginEnabled, Plugin, ResolveFromAST } from '../../types/config.ts';
import { getStaticConfig } from '../../typescript/ast-helpers.ts';
import { isDirectory } from '../../util/fs.ts';
import { _dirGlob } from '../../util/glob.ts';
import { toEntry } from '../../util/input.ts';
import { join } from '../../util/path.ts';
import { hasDependency } from '../../util/plugin.ts';
import type { DrizzleConfig } from './types.ts';

// https://orm.drizzle.team/kit-docs/overview

const title = 'Drizzle';

const enablers = ['drizzle-kit'];

const isEnabled: IsPluginEnabled = ({ dependencies }) => hasDependency(dependencies, enablers);

const config = ['drizzle.config.{ts,js,json}'];

const defineConfig = { module: 'drizzle-kit', name: 'defineConfig' };

const schemaFiles = (dir: string) => join(dir, '*.{ts,js,cjs,mjs,mts,cts}');

// drizzle-kit reads the files directly inside each matching schema folder.
const toSchemaPatterns = (pattern: string, cwd: string) => {
  if (isDirectory(cwd, pattern)) return [schemaFiles(pattern)];
  if (!isDynamicPattern(pattern)) return [pattern];
  const folders = _dirGlob({ cwd, patterns: [pattern] });
  return [pattern, ...Array.from(folders, schemaFiles)];
};

const resolveFromAST: ResolveFromAST = (program, options) => {
  const config: DrizzleConfig | undefined = getStaticConfig(program, { schema: true }, defineConfig);
  if (!config) return { isLoadConfig: true };
  return { inputs: resolveConfig(config, options), isLoadConfig: false };
};

const resolveConfig = ({ schema }: DrizzleConfig, { cwd }: { cwd: string }) => {
  if (!schema) return [];
  return [schema]
    .flat()
    .flatMap(pattern => toSchemaPatterns(pattern, cwd))
    .map(pattern => toEntry(pattern, { production: true }));
};

const args: Args = {
  binaries: ['drizzle-kit'],
  config: ['config'],
};

const plugin: Plugin = {
  title,
  enablers,
  isEnabled,
  config,
  resolveFromAST,
  resolveConfig,
  args,
};

export default plugin;
