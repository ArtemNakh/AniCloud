import { FilmMediaLinkField } from './entities/film.interface.js';

export type FilmMediaTarget = {
  field: FilmMediaLinkField;
};

export const FILM_MEDIA_TARGETS = {
  logo: {
    field: 'logoLink',
  },
  trailer: {
    field: 'trailerLink',
  },
} as const satisfies Record<'logo' | 'trailer', FilmMediaTarget>;
