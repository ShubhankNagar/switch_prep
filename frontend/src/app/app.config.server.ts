import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { CONTENT_READER } from './core/content.service';
import { SITE_URL } from './core/seo.service';

/** Kept between pages: the prerenderer draws hundreds of them in one process. */
const parsed = new Map<string, Promise<unknown>>();
const read = (file: string) => {
  if (!parsed.has(file)) parsed.set(file, readFile(join(process.cwd(), 'public/content', file), 'utf8').then(t => JSON.parse(t)));
  return parsed.get(file)!;
};

export const config = mergeApplicationConfig(appConfig, {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: CONTENT_READER, useValue: read },
    { provide: SITE_URL, useValue: (process.env['SITE_URL'] || 'http://localhost:4200').replace(/\/*$/, '/') },
  ],
} satisfies ApplicationConfig);
