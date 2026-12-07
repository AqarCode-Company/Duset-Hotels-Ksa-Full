import { environment } from '../../../environments/environment';

/**
 * Catalog images arrive from the API as site-relative paths such as
 * /images/uploads/538/photo.webp. Those files are served by the public site,
 * not by this deployment, so a relative path is prefixed with
 * environment.assetBaseUrl. Absolute URLs (http, https, protocol-relative,
 * data) are returned untouched, and an empty path stays empty so an <img> is
 * not given a URL that would only 404.
 */
export const assetUrl = (path: string | null | undefined): string => {
  const value = (path ?? '').trim();
  if (!value) return '';
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(value) || value.startsWith('data:')) return value;

  const base = environment.assetBaseUrl.replace(/\/+$/, '');
  return `${base}${value.startsWith('/') ? '' : '/'}${value}`;
};
