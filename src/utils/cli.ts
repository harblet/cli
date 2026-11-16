import { defineConfig, processConfig } from 'zodline';
import type { CommandRegistry } from './command-registry.js';
import { loadCommands, resolveArgv } from './command-registry.js';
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
  const resolvedArgv = resolveArgv(argv);
  try {
    const commands = await loadCommands(commandRegistry, resolvedArgv);
    const { args, command, options } = processConfig(
      defineConfig({ commands, meta }),
      resolvedArgv,
    );
    await command.action(options, args);
    return ExitCode.Success;
  } catch (error) {
    const cliError = resolveCliError(error);
    printError(cliError, { isVerbose: argv.includes('--verbose') });
    return cliError.exitCode;
  }
}
