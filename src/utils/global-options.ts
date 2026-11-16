import { z } from 'zod';
import { defineOptions } from 'zodline';

const globalOptionsShape = {
  help: z.boolean().optional().describe('Print this help.'),
  verbose: z.boolean().optional().describe('Print the detail behind an error.'),
  version: z.boolean().optional().describe("Print the CLI's version."),
};

export function defineCommandOptions<TShape extends z.ZodRawShape>(
  shape: TShape,
) {
  return defineOptions(z.object({ ...shape, ...globalOptionsShape }));
}
