export type Detail = [label: string, value: string];

interface Table {
  emptyText: string;
  headers: string[];
  rows: string[][];
}

export function printDetails(details: Detail[]): void {
  const labelWidth = Math.max(...details.map(([label]) => label.length));
  for (const [label, value] of details) {
    console.log(`${label.padEnd(labelWidth)}  ${value}`);
  }
}

export function printTable({ emptyText, headers, rows }: Table): void {
  if (rows.length === 0) {
    console.log(emptyText);
    return;
  }
  const columnWidths = headers.map((header, columnIndex) =>
    Math.max(header.length, ...rows.map(row => row[columnIndex]?.length ?? 0)),
  );
  for (const cells of [headers, ...rows]) {
    console.log(
      cells
        .map((cell, columnIndex) => cell.padEnd(columnWidths[columnIndex] ?? 0))
        .join('  ')
        .trimEnd(),
    );
  }
}
