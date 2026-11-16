import type { Command } from './command.js';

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

export function resolveArgv(argv: string[], commandNames: string[]): string[] {
  const expandedArgv = argv.map(arg => SHORT_FLAG_EXPANSIONS[arg] ?? arg);
  if (expandedArgv.includes('--version')) {
    return ['--version'];
  }
  const [noun, ...otherWords] = resolveCommandWords(expandedArgv);
  if (noun === undefined) {
    return ['--help'];
  }
  const isNounAlone =
    otherWords.length === 0 &&
    !commandNames.includes(noun) &&
    commandNames.some(name => name.startsWith(`${noun} `));
  return isNounAlone && !expandedArgv.includes('--help')
    ? [...expandedArgv, '--help']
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
