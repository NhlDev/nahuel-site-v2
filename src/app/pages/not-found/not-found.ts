import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

import { Lang } from '../../constant/profile';
import { PROJECTS_SEGMENT } from '../../constant/projects';
import { JOB_TITLE, Seo } from '../../services/seo';

const TEXTS: Record<Lang, { title: string; text: string; home: string; projects: string; seoTitle: string }> = {
  'es-AR': {
    title: 'No encontramos esta página',
    text: 'El enlace puede estar mal escrito o la página ya no existe. Podés volver al inicio o mirar los proyectos.',
    home: 'Ir al inicio',
    projects: 'Ver proyectos',
    seoTitle: 'Página no encontrada | Nahuel Alderete',
  },
  'en-US': {
    title: 'Page not found',
    text: 'The link may be mistyped or the page no longer exists. You can go back home or take a look at the projects.',
    home: 'Go home',
    projects: 'View projects',
    seoTitle: 'Page not found | Nahuel Alderete',
  },
};

/** 404: se sirve con status 404 desde el servidor (ver app.routes.server.ts) y no se indexa. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './not-found.html',
  styleUrl: './not-found.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {
  private seo = inject(Seo);
  readonly lang = this.seo.locale;
  readonly texts = TEXTS[this.lang];
  readonly segment = PROJECTS_SEGMENT[this.lang];

  constructor() {
    this.seo.set({
      paths: { 'es-AR': '', 'en-US': '' },
      title: this.texts.seoTitle,
      description: JOB_TITLE,
      noindex: true,
    });
  }
}
