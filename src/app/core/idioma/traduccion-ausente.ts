import { Injectable } from '@angular/core';
import { MissingTranslationHandler, MissingTranslationHandlerParams } from '@ngx-translate/core';

@Injectable()
export class TraduccionAusente implements MissingTranslationHandler {
  handle(parametros: MissingTranslationHandlerParams): string {
    console.warn(`Falta la traducción de "${parametros.key}"`);
    return '';
  }
}
