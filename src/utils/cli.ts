import type { ProcessResult } from 'zodline';
import { defineConfig, processConfig } from 'zodline';
import { ensureAuthentication } from './authentication.js';
import type { CommandRegistry } from './command-registry.js';
import { loadCommands, resolveArgv } from './command-registry.js';
import type { Command } from './command.js';
import { printError, resolveCliError } from './error-mapping.js';
import { ExitCode } from './errors.js';

export interface CliMeta {
  description: string;
  name: string;
  version: string;
}

export async function runCli(
  commandRegistry: CommandRegistry,
  { argv, meta }: { argv: string[]; meta: CliMeta },
): Promise<ExitCode> {
  const resolvedArgv = resolveArgv(argv, Object.keys(commandRegistry));
  try {
    const commands = await loadCommands(commandRegistry, resolvedArgv);
    const { args, command, options } = processConfig(
      defineConfig({ commands, meta }),
      resolvedArgv,
    ) as ProcessResult<Command>;
    if (command.authentication === 'required') {
      await ensureAuthentication();
    }
    await command.action(options, args);
    return ExitCode.Success;
  } catch (error) {
    const cliError = resolveCliError(error);
    printError(cliError, { isVerbose: argv.includes('--verbose') });
    return cliError.exitCode;
  }
}
