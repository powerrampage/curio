import type { Photo } from '../../src/lib/types.ts';
import { fetchJson } from './http.ts';

const apiUrl = 'https://api.unsplash.com';
const referral = 'utm_source=curio&utm_medium=referral';
const imageSize = 'auto=format&fit=crop&w=1600&h=1000&q=75';

export interface UnsplashPhoto {
  alt_description: string | null;
  color: string | null;
  urls: { raw: string };
  links: { download_location: string };
  user: { name: string; links: { html: string } };
}

interface SearchResults {
  results: UnsplashPhoto[];
}

export type PhotoFinder = (query: string) => Promise<Photo | undefined>;

export function unsplashPhotos(accessKey: string): PhotoFinder {
  const headers = { Authorization: `Client-ID ${accessKey}`, 'Accept-Version': 'v1' };
  return async (query) => {
    const search = new URLSearchParams({ query, orientation: 'landscape', content_filter: 'high', per_page: '1' });
    const [photo] = (await fetchJson<SearchResults>(`${apiUrl}/search/photos?${search}`, headers)).results;
    if (!photo) return undefined;
    await fetchJson(photo.links.download_location, headers);
    return toPhoto(photo, query);
  };
}

export function toPhoto(photo: UnsplashPhoto, query: string): Photo {
  return {
    url: `${photo.urls.raw}${photo.urls.raw.includes('?') ? '&' : '?'}${imageSize}`,
    alt: photo.alt_description ?? query,
    color: photo.color ?? '#d8d2c8',
    photographer: photo.user.name,
    photographerUrl: `${photo.user.links.html}?${referral}`,
    sourceUrl: `https://unsplash.com/?${referral}`,
  };
}
