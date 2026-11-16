import type { CommandDefinition } from 'zodline';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- A narrower type rejects zodline commands with options or args.
export type Command = CommandDefinition<any, any>;

export type CommandRegistry = Record<
  string,
  () => Promise<{ default: Command }>
>;

const SHORT_FLAG_EXPANSIONS: Record<string, string> = {
  '-h': '--help',
  '-v': '--version',
};

export async function loadCommands(
  commandRegistry: CommandRegistry,
  argv: string[],
): Promise<Record<string, Command>> {
  const commandName = resolveCommandName(Object.keys(commandRegistry), argv);
  const loadedEntries = await Promise.all(
    Object.entries(commandRegistry)
      .filter(([name]) => commandName === undefined || name === commandName)
      .map(async ([name, importCommand]) => [
        name,
        (await importCommand()).default,
      ]),
  );
  return Object.fromEntries(loadedEntries);
}

export function resolveArgv(argv: string[]): string[] {
  const expandedArgv = argv.map(arg => SHORT_FLAG_EXPANSIONS[arg] ?? arg);
  if (expandedArgv.includes('--version')) {
    return ['--version'];
  }
  return resolveCommandWords(expandedArgv).length === 0
    ? ['--help']
    : expandedArgv;
}

function resolveCommandName(
  commandNames: string[],
  argv: string[],
): string | undefined {
  const words = resolveCommandWords(argv);
  for (let wordCount = words.length; wordCount > 0; wordCount--) {
    const candidate = words.slice(0, wordCount).join(' ');
    if (commandNames.includes(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function resolveCommandWords(argv: string[]): string[] {
  const firstFlagIndex = argv.findIndex(arg => arg.startsWith('-'));
  return firstFlagIndex === -1 ? argv : argv.slice(0, firstFlagIndex);
}
