import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { APP_CONFIG, DEFAULT_APP_CONFIG } from './core/config/app-config.token';
import { apiToggleInterceptor } from './core/http/api-toggle.interceptor';
import { credentialsInterceptor } from './core/http/credentials.interceptor';
import { languageInterceptor } from './core/http/language.interceptor';
import { problemDetailsInterceptor } from './core/http/problem-details.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        apiToggleInterceptor,
        credentialsInterceptor,
        languageInterceptor,
        problemDetailsInterceptor,
      ]),
    ),
    { provide: APP_CONFIG, useValue: DEFAULT_APP_CONFIG },
  ],
};
