/**
 * ✏️  TUDO que é texto/data editável mora aqui.
 */

/** ⚠️ TROCAR pela data real em que vocês começaram (fuso de Brasília). */
export const RELATIONSHIP_START = '2026-02-14T00:00:00-03:00';

export const NAME = 'Evellyn';
export const NICKNAME = 'Minha pequena';
export const SIGNATURE = 'Anderson';

export const HERO = {
  kicker: 'Uma declaração em movimento',
  sub: 'Role devagar. Cada pedaço daqui foi feito pensando em você.',
};

/** Frases que entram e saem sincronizadas com o filme do scroll. `at` = 0..1 do progresso. */
export const FILM_LINES: { at: number; text: string; em?: string }[] = [
  { at: 0.06, text: 'Tem gente que chega', em: 'e muda o silêncio de lugar.' },
  { at: 0.26, text: 'Você chegou', em: 'e mudou o meu mundo inteiro.' },
  { at: 0.46, text: 'Do metrô às escadas amarelas,', em: 'do jantar ao treino de domingo —' },
  { at: 0.66, text: 'todo lugar vira casa', em: 'quando é com você.' },
  { at: 0.86, text: 'Então eu guardei tudo aqui.', em: 'Pra você nunca esquecer.' },
];

export const GALLERY = {
  title: 'Nossos arquivos',
  intro: 'Cada foto carrega o carimbo exato do momento em que foi tirada — dia, hora e lugar. Um passaporte só nosso.',
};

export const JOURNEY = {
  title: 'Nossa jornada',
  counterLabel: 'Juntos há',
};

export const LETTER: string[] = [
  'Minha pequena,',
  'eu poderia ter escrito isso num papel, mas papel amassa e você merece algo que se mova do jeito que você move tudo em mim.',
  'Obrigado pelos biquinhos, pelas caretas, pelo cabelo cacheado que ocupa o travesseiro inteiro, pela paciência nos dias difíceis e pelo riso nos dias comuns — que do seu lado nunca são comuns.',
  'Eu não sei tudo sobre o futuro. Mas sei que quero você em cada capítulo dele.',
];

export const FINALE = {
  line1: 'Eu te amo,',
  line2: 'minha pequena.',
  cta: 'Toque aqui',
  after: 'Pra sempre nós. ♥',
};
