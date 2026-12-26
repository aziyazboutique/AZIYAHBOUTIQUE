import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

function rewriteLocalAssets<T>(value: T, targetOrigin: string | null): T {
  if (!targetOrigin) return value;
  if (typeof value === 'string') {
    if (value.startsWith('http://localhost:4000/')) {
      return `${targetOrigin}${value.slice('http://localhost:4000'.length)}` as unknown as T;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => rewriteLocalAssets(item, targetOrigin)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = rewriteLocalAssets(v, targetOrigin);
    }
    return out as T;
  }
  return value;
}

@Injectable()
export class ResponseEnvelopeInterceptor<T> implements NestInterceptor<T, { success: boolean; data: T }> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<{ success: boolean; data: T }> {
    const configuredOrigin =
      process.env.API_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '';
    const targetOrigin =
      configuredOrigin && configuredOrigin !== 'http://localhost:4000'
        ? configuredOrigin.replace(/\/$/, '')
        : null;

    return next.handle().pipe(
      map((data) => {
        const normalized = rewriteLocalAssets(data, targetOrigin);
        if (
          normalized &&
          typeof normalized === 'object' &&
          'success' in (normalized as Record<string, unknown>)
        ) {
          return normalized as unknown as { success: boolean; data: T };
        }
        return {
          success: true,
          data: normalized,
        };
      }),
    );
  }
}
