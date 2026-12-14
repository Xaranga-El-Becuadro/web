import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideMissingTranslationHandler, provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { IDIOMA_PREDETERMINADO, IDIOMAS_DISPONIBLES } from '@core/idioma/idioma';
import { TraduccionAusente } from '@core/idioma/traduccion-ausente';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideTranslateService({
      lang: IDIOMA_PREDETERMINADO,
      fallbackLang: IDIOMA_PREDETERMINADO,
      langs: [...IDIOMAS_DISPONIBLES],
      loader: provideTranslateHttpLoader({ prefix: './i18n/', suffix: '.json' }),
      missingTranslationHandler: provideMissingTranslationHandler(TraduccionAusente),
    }),
  ],
};
