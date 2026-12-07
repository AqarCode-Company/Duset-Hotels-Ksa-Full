import { HttpErrorResponse } from '@angular/common/http';

/** One place that turns a failed request into the sentence a person reads. */
export function describeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Could not reach the API';
    return `The API answered with HTTP ${error.status}`;
  }
  return error instanceof Error ? error.message : 'Unknown error';
}
