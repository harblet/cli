import { inspect, stripVTControlCharacters } from 'node:util';
import { ZodError } from 'zod';
import { ZodlineError } from 'zodline';
import { printError as printErrorDiagnostic } from './diagnostics.js';
import {
  ApiError,
  CliError,
  InvalidParameterError,
  UnexpectedError,
  UnexpectedResponseError,
} from './errors.js';

export interface ApiErrorResponse {
  code?: string;
  error?: string;
  error_description?: string;
  message?: string;
  status: number;
  statusText: string;
}

const SENTENCE_END_PATTERN = /[.!?]$/;

export function printError(
  cliError: CliError,
  { isVerbose }: { isVerbose: boolean },
): void {
  if (isVerbose) {
    process.stderr.write(`${inspect(cliError)}\n`);
  }
  const message = resolveSentence(cliError.message);
  printErrorDiagnostic(
    cliError.fix === null ? [message] : [message, cliError.fix],
  );
}

export function resolveApiError({
  code,
  error,
  error_description,
  message,
  status,
  statusText,
}: ApiErrorResponse): CliError {
  const receivedCode = code ?? error;
  if (receivedCode === undefined) {
    return new UnexpectedResponseError(status);
  }
  return new ApiError({
    code: receivedCode,
    message: message ?? error_description ?? statusText,
    status,
  });
}

export function resolveCliError(error: unknown): CliError {
  if (error instanceof CliError) {
    return error;
  }
  if (error instanceof ZodError) {
    return new InvalidParameterError(resolveZodErrorMessage(error), {
      cause: error,
    });
  }
  if (error instanceof ZodlineError) {
    return new InvalidParameterError(
      resolveSentence(stripVTControlCharacters(error.message)),
      { cause: error },
    );
  }
  return new UnexpectedError(error);
}

function resolveFlagName(key: string): string {
  return key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
}

function resolveSentence(message: string): string {
  return SENTENCE_END_PATTERN.test(message) ? message : `${message}.`;
}

function resolveZodErrorMessage({ issues: [issue] }: ZodError): string {
  if (issue === undefined) {
    return 'An option is invalid.';
  }
  const [key] = issue.path;
  const sentence = resolveSentence(issue.message);
  return typeof key === 'string'
    ? `The value of --${resolveFlagName(key)} is invalid. ${sentence}`
    : sentence;
}
