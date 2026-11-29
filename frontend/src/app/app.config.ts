import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { NavigationError, provideRouter, withComponentInputBinding, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router';
import { routes } from './app.routes';
import { apiInterceptor } from './core/http.interceptor';
import { ConfigService } from './core/config.service';

registerLocaleData(localeFr);   // dates en français (lundi 3 novembre…)

/**
 * Onglet resté ouvert pendant une mise en ligne : les anciens fichiers JS des pages n'existent plus,
 * la navigation échoue et la page reste blanche. On recharge alors une fois vers l'adresse demandée
 * (l'heure du dernier essai, en sessionStorage, évite une boucle si le fichier manque vraiment).
 */
function reloadOnStaleChunk(e: NavigationError) {
  const msg = String((e.error as Error)?.message ?? e.error);
  if (!/dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(msg)) return;
  const key = 'stale-chunk-reload';
  try {
    if (Date.now() - Number(sessionStorage.getItem(key) || 0) < 30_000) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch { /* stockage indisponible : on recharge quand même */ }
  location.assign(e.url);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'fr' },
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
      withNavigationErrorHandler(reloadOnStaleChunk)),
    provideHttpClient(withInterceptors([apiInterceptor])),
    provideAppInitializer(() => inject(ConfigService).load()),
  ],
};
