import { styleText } from 'node:util';

type SymbolColor = 'blue' | 'red';

export function printError(lines: string[]): void {
  printDiagnostic(lines, { color: 'red', symbol: '■' });
}

export function printNotice(text: string): void {
  printDiagnostic(text.split('\n'), { color: 'blue', symbol: '●' });
}

function isColorEnabled(): boolean {
  return (
    Boolean(process.stderr.isTTY) &&
    !process.env.NO_COLOR &&
    process.env.TERM !== 'dumb'
  );
}

function printDiagnostic(
  [firstLine = '', ...continuationLines]: string[],
  { color, symbol }: { color: SymbolColor; symbol: string },
): void {
  const styledSymbol = isColorEnabled()
    ? styleText(color, symbol, { validateStream: false })
    : symbol;
  const lines = [
    `${styledSymbol}  ${firstLine}`,
    ...continuationLines.map(line => `   ${line}`),
  ];
  process.stderr.write(`${lines.join('\n')}\n`);
}
