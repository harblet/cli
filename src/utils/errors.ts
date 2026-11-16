import { ISSUES_URL } from '../config/consts.js';

export const ExitCode = {
  Error: 1,
  InvalidParameter: 2,
  NotLoggedIn: 3,
  Success: 0,
} as const;

export type ExitCode = (typeof ExitCode)[keyof typeof ExitCode];

interface CliErrorOptions {
  cause?: unknown;
  code: string;
  exitCode: ExitCode;
  fix: string | null;
  message: string;
}

export class CliError extends Error {
  readonly code: string;
  readonly exitCode: ExitCode;
  readonly fix: string | null;

  constructor({ cause, code, exitCode, fix, message }: CliErrorOptions) {
    super(message, { cause });
    this.code = code;
    this.exitCode = exitCode;
    this.fix = fix;
    this.name = new.target.name;
  }
}

export class AmbiguousNameError extends CliError {
  constructor(message: string, { fix }: { fix: string }) {
    super({
      code: 'ambiguous_name',
      exitCode: ExitCode.InvalidParameter,
      fix,
      message,
    });
  }
}

export class ApiError extends CliError {
  constructor({
    code,
    message,
    status,
  }: {
    code: string;
    message: string;
    status: number;
  }) {
    super({
      code,
      exitCode: status === 401 ? ExitCode.NotLoggedIn : ExitCode.Error,
      fix: null,
      message,
    });
  }
}

export class DeploymentCancelledError extends CliError {
  constructor() {
    super({
      code: 'deployment_cancelled',
      exitCode: ExitCode.Error,
      fix: 'Run the command again to deploy.',
      message: 'The deployment was cancelled.',
    });
  }
}

export class DeploymentFailedError extends CliError {
  constructor(reason: string | null) {
    super({
      code: 'deployment_failed',
      exitCode: ExitCode.Error,
      fix: 'The version before it keeps running. Fix the cause and run the command again.',
      message: reason ?? 'The deployment failed.',
    });
  }
}

export class InvalidConfigError extends CliError {
  constructor(filePath: string) {
    super({
      code: 'invalid_config',
      exitCode: ExitCode.Error,
      fix: 'Correct the JSON in that file, or delete it and run "harblet login" again.',
      message: `The file ${filePath} is not valid JSON.`,
    });
  }
}

export class InvalidParameterError extends CliError {
  constructor(message: string, { cause }: { cause: unknown }) {
    super({
      cause,
      code: 'invalid_parameter',
      exitCode: ExitCode.InvalidParameter,
      fix: 'Run the command with --help to see its options.',
      message,
    });
  }
}

export class LoginDeniedError extends CliError {
  constructor() {
    super({
      code: 'login_denied',
      exitCode: ExitCode.Error,
      fix: 'Run "harblet login" again to approve it.',
      message: 'The login was denied in the browser.',
    });
  }
}

export class LoginExpiredError extends CliError {
  constructor() {
    super({
      code: 'login_expired',
      exitCode: ExitCode.Error,
      fix: 'Run "harblet login" again and approve the code before it expires.',
      message: 'The login code expired before it was approved.',
    });
  }
}

export class MissingParameterError extends CliError {
  constructor(flag: string, { fix }: { fix: string }) {
    super({
      code: 'missing_parameter',
      exitCode: ExitCode.InvalidParameter,
      fix,
      message: `The command needs ${flag}.`,
    });
  }
}

export class MissingUrlError extends CliError {
  constructor() {
    super({
      code: 'missing_parameter',
      exitCode: ExitCode.InvalidParameter,
      fix: 'Pass --url with the address of your Harblet, such as "harblet login --url https://harblet.example.com".',
      message: 'There is no Harblet to log in to.',
    });
  }
}

export class NotLoggedInError extends CliError {
  constructor() {
    super({
      code: 'not_logged_in',
      exitCode: ExitCode.NotLoggedIn,
      fix: 'Run "harblet login".',
      message: 'You are not logged in.',
    });
  }
}

export class SessionEndedError extends CliError {
  constructor() {
    super({
      code: 'session_ended',
      exitCode: ExitCode.NotLoggedIn,
      fix: 'Run "harblet login" to log in again.',
      message: 'Your session has expired or was ended.',
    });
  }
}

export class UnexpectedError extends CliError {
  constructor(cause: unknown) {
    super({
      cause,
      code: 'unexpected',
      exitCode: ExitCode.Error,
      fix: `Run the command again with --verbose, and report it at ${ISSUES_URL} if it persists.`,
      message: cause instanceof Error ? cause.message : String(cause),
    });
  }
}

export class UnexpectedResponseError extends CliError {
  constructor(status: number) {
    super({
      code: 'unexpected_response',
      exitCode: ExitCode.Error,
      fix: 'Check that the URL is the address of your Harblet and that your Harblet is up to date.',
      message: `The server answered with status ${status}, which is not an answer from Harblet.`,
    });
  }
}

export class UnreachableError extends CliError {
  constructor(url: string, { cause }: { cause: unknown }) {
    super({
      cause,
      code: 'unreachable',
      exitCode: ExitCode.Error,
      fix: 'Check the URL and that your Harblet is running.',
      message: `${url} cannot be reached.`,
    });
  }
}

export class UnknownNameError extends CliError {
  constructor(message: string, { fix }: { fix: string }) {
    super({
      code: 'unknown_name',
      exitCode: ExitCode.InvalidParameter,
      fix,
      message,
    });
  }
}
