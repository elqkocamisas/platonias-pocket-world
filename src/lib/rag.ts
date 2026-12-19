import { RESPUESTAS_CRITICAS, pick, type Disciplina } from "./lagrange";

export type RagFileKind = "pdf" | "texto" | "html" | "json";

export type RagChunk = {
  id: string;
  docId: string;
  docName: string;
  index: number;
  text: string;
};

export type RagDocument = {
  id: string;
  name: string;
  kind: RagFileKind;
  size: number;
  chars: number;
  addedAt: string;
  active: boolean;
  chunks: RagChunk[];
};

export type RagCitation = {
  docId: string;
  docName: string;
  quote: string;
  score: number;
};

export type RagHit = {
  chunk: RagChunk;
  score: number;
  matchedTerms: string[];
};

export type RagIndex = {
  chunks: RagChunk[];
  terms: Map<string, { df: number; postings: Map<number, number> }>;
  lengths: number[];
  avgLength: number;
};

export type CorpusStats = {
  documents: number;
  activeDocuments: number;
  chunks: number;
  chars: number;
};

export type ChunkOptions = {
  maxChars?: number;
  overlapChars?: number;
  minChars?: number;
};

export type RetrieveOptions = {
  limit?: number;
  perDocument?: number;
  minScore?: number;
};

const STOPWORDS = new Set(
  `a al algo algun alguna algunas alguno algunos ante antes aquel aquella aquellas aquellos aqui asi aun
  bajo cada casi como con contra cual cuales cuando de del desde donde dos el ella ellas ello ellos en
  entre era eran eres es esa esas ese eso esos esta estaba estado estamos estan estar estas este esto
  estos estoy fue fueron ha haber habia han hasta hay la las le les lo los mas me mi mis mucho muy
  nada ni no nos nosotros nuestra nuestro o os otra otras otro otros para pero poco por porque que
  quien quienes se sea sean segun ser si sin sobre son soy su sus tambien tanto te tener tiene tienen
  todo todos tu tus un una unas uno unos vosotros y ya yo
  about after all also and any are as at be because been before being but by can could did do does
  doing for from had has have having he her here hers him his how i if in into is it its just me
  more most my no not now of on once only or other our out over own same she should so some such
  than that the their them then there these they this those through to too under until up very was
  we were what when where which while who whom why will with would you your`.split(/\s+/),
);

export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .split("\u0000")
    .join(" ")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const normalized = normalizeForMatch(text);
  return normalized
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token) && !/^\d+$/.test(token));
}

function unique<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

function splitSentences(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .flatMap((paragraph) =>
      (paragraph.match(/[^.!?…\n]+[.!?…]*/g) ?? [paragraph]).map((sentence) => sentence.trim()),
    )
    .filter((sentence) => sentence.length > 0);
}

function splitLongUnit(unit: string, maxChars: number): string[] {
  const words = unit.split(/\s+/).filter(Boolean);
  const parts: string[] = [];
  let current = "";

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        parts.push(current);
        current = "";
      }
      for (let start = 0; start < word.length; start += maxChars) {
        parts.push(word.slice(start, start + maxChars));
      }
      continue;
    }

    if (current && current.length + word.length + 1 > maxChars) {
      parts.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }

  if (current) parts.push(current);
  return parts;
}

export function chunkText(text: string, options: ChunkOptions = {}): string[] {
  const maxChars = Math.max(200, options.maxChars ?? 900);
  const overlapChars = Math.min(Math.max(0, options.overlapChars ?? 160), Math.floor(maxChars / 2));
  const minChars = Math.max(1, options.minChars ?? 60);
  const normalized = normalizeText(text);
  if (!normalized) return [];

  const units = splitSentences(normalized).flatMap((unit) =>
    unit.length > maxChars ? splitLongUnit(unit, maxChars) : [unit],
  );
  if (units.length === 0) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < units.length) {
    let end = start;
    let length = 0;

    while (end < units.length) {
      const unit = units[end];
      if (unit === undefined) break;
      const nextLength = length === 0 ? unit.length : length + 1 + unit.length;
      if (nextLength > maxChars && end > start) break;
      length = nextLength;
      end += 1;
    }

    const piece = units.slice(start, end).join(" ").trim();
    if (piece) {
      if (piece.length < minChars && chunks.length > 0) {
        chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${piece}`;
      } else {
        chunks.push(piece);
      }
    }

    if (end >= units.length) break;

    let overlapStart = end;
    let overlapLength = 0;
    while (overlapStart > start && overlapLength < overlapChars) {
      overlapStart -= 1;
      overlapLength += (units[overlapStart]?.length ?? 0) + 1;
    }
    start = Math.max(start + 1, overlapStart);
  }

  return chunks;
}

export function buildIndex(documents: readonly RagDocument[]): RagIndex {
  const chunks: RagChunk[] = [];
  const terms = new Map<string, { df: number; postings: Map<number, number> }>();
  const lengths: number[] = [];

  for (const document of documents) {
    if (!document.active) continue;

    for (const chunk of document.chunks) {
      const chunkIndex = chunks.length;
      chunks.push(chunk);

      const tokens = tokenize(chunk.text);
      lengths.push(tokens.length);

      const frequencies = new Map<string, number>();
      for (const token of tokens) {
        frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
      }

      for (const [term, frequency] of frequencies) {
        let entry = terms.get(term);
        if (!entry) {
          entry = { df: 0, postings: new Map() };
          terms.set(term, entry);
        }
        entry.df += 1;
        entry.postings.set(chunkIndex, frequency);
      }
    }
  }

  const totalLength = lengths.reduce((total, length) => total + length, 0);
  return {
    chunks,
    terms,
    lengths,
    avgLength: lengths.length > 0 ? totalLength / lengths.length : 0,
  };
}

function expandTerm(term: string, vocabulary: ReadonlyMap<string, unknown>): string[] {
  const matches: string[] = [];

  for (const candidate of vocabulary.keys()) {
    if (candidate === term) {
      matches.push(candidate);
    } else if (term.length >= 4 && candidate.startsWith(term)) {
      matches.push(candidate);
    } else if (candidate.length >= 4 && term.startsWith(candidate)) {
      matches.push(candidate);
    }
  }

  return matches;
}

export function retrieve(index: RagIndex, query: string, options: RetrieveOptions = {}): RagHit[] {
  const limit = Math.max(1, options.limit ?? 4);
  const perDocument = Math.max(1, options.perDocument ?? 2);
  const minScore = options.minScore ?? 0.01;

  const queryTokens = unique(tokenize(query));
  if (queryTokens.length === 0 || index.chunks.length === 0) return [];

  const vocabulary = index.terms;
  const queryTerms = new Set<string>();
  for (const token of queryTokens) {
    for (const term of expandTerm(token, vocabulary)) queryTerms.add(term);
  }
  if (queryTerms.size === 0) return [];

  const scores = new Map<number, number>();
  const matched = new Map<number, Set<string>>();
  const k1 = 1.5;
  const b = 0.75;

  for (const term of queryTerms) {
    const entry = index.terms.get(term);
    if (!entry) continue;

    const idf = Math.log(1 + (index.chunks.length - entry.df + 0.5) / (entry.df + 0.5));

    for (const [chunkIndex, frequency] of entry.postings) {
      const length = index.lengths[chunkIndex] ?? 0;
      const normalization = index.avgLength > 0 ? 1 - b + (b * length) / index.avgLength : 1;
      const score = idf * ((frequency * (k1 + 1)) / (frequency + k1 * normalization));

      scores.set(chunkIndex, (scores.get(chunkIndex) ?? 0) + score);

      let termsForChunk = matched.get(chunkIndex);
      if (!termsForChunk) {
        termsForChunk = new Set();
        matched.set(chunkIndex, termsForChunk);
      }
      termsForChunk.add(term);
    }
  }

  const normalizedQuery = normalizeForMatch(query);
  const ranked = [...scores.entries()]
    .map(([chunkIndex, score]) => {
      const chunk = index.chunks[chunkIndex];
      if (!chunk) return null;
      const phraseBonus =
        normalizedQuery.length >= 12 && normalizeForMatch(chunk.text).includes(normalizedQuery)
          ? 2
          : 0;
      return {
        chunk,
        score: score + phraseBonus,
        matchedTerms: [...(matched.get(chunkIndex) ?? [])],
      } satisfies RagHit;
    })
    .filter((hit): hit is RagHit => hit !== null && hit.score >= minScore)
    .sort((left, right) => right.score - left.score);

  const picked: RagHit[] = [];
  const perDocumentCount = new Map<string, number>();

  for (const hit of ranked) {
    const count = perDocumentCount.get(hit.chunk.docId) ?? 0;
    if (count >= perDocument) continue;
    perDocumentCount.set(hit.chunk.docId, count + 1);
    picked.push(hit);
    if (picked.length >= limit) break;
  }

  return picked;
}

function trimTo(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function extractQuote(text: string, query: string, maxChars = 240): string {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return trimTo(text, maxChars);

  const queryTerms = unique(tokenize(query));
  let best = sentences[0] ?? text;
  let bestScore = -1;

  for (const sentence of sentences) {
    const tokens = tokenize(sentence);
    let matches = 0;
    for (const token of tokens) {
      if (queryTerms.some((term) => token.startsWith(term) || term.startsWith(token))) {
        matches += 1;
      }
    }
    const score = matches / Math.sqrt(tokens.length + 1);
    if (score > bestScore) {
      bestScore = score;
      best = sentence;
    }
  }

  return trimTo(best, maxChars);
}

const PLANTILLAS: Record<string, readonly string[]> = {
  miedo: [
    "«{doc}» dice: {cita} Tú afirmas: {voz} ¿Qué parte de tu afirmación sobrevive cuando la pones a prueba contra ese pasaje?",
    "En «{doc}» se lee: {cita} Si eso es cierto, ¿qué te impide mirar lo que tu frase {voz} deja fuera?",
    "El texto «{doc}» insiste: {cita} ¿A quién beneficia que tú sigas sosteniendo {voz} sin responderle?",
  ],
  control: [
    "«{doc}» sostiene: {cita} Si eso es cierto, ¿quién gana cuando tú dices {voz}?",
    "En «{doc}» aparece: {cita} ¿Qué norma oculta defiende tu frase {voz} frente a ese pasaje?",
    "El pasaje de «{doc}» dice: {cita} ¿Qué tendrías que admitir para que {voz} dejara de ser una obediencia disfrazada?",
  ],
  legitimidad: [
    "«{doc}» afirma: {cita} Tú dices: {voz} ¿Quién tiene autoridad para decidir cuál de las dos versiones es razonable?",
    "En «{doc}» se lee: {cita} ¿Qué institución o costumbre protege tu frase {voz}?",
    "El texto «{doc}» plantea: {cita} ¿Qué evidencia te falta para sostener {voz} ante quien piensa distinto?",
  ],
  salud: [
    "«{doc}» dice: {cita} Tú afirmas: {voz} ¿Qué se patologiza y qué se normaliza en cada una de esas frases?",
    "En «{doc}» se lee: {cita} ¿Qué reacción tuya convierte {voz} en síntoma y a quién conviene ese diagnóstico?",
    "El pasaje de «{doc}» señala: {cita} ¿Qué parte de {voz} es tuya y qué parte es una etiqueta heredada?",
  ],
  silencio: [
    "«{doc}» dice: {cita} Tú afirmas: {voz} ¿Qué callas para poder seguir diciéndolo?",
    "En «{doc}» se lee: {cita} ¿Qué omisión sostiene tu frase {voz} y qué te costaría nombrarla?",
    "El texto «{doc}» apunta: {cita} ¿Qué no estás diciendo cuando dices {voz}?",
  ],
  responsabilidad: [
    "«{doc}» sostiene: {cita} Tú dices: {voz} ¿De quién es la culpa que cargas y no te corresponde en esa frase?",
    "En «{doc}» se lee: {cita} ¿Qué responsabilidad desaparece cuando explicas {voz} así?",
    "El pasaje de «{doc}» afirma: {cita} ¿Qué tendrías que hacer distinto si {voz} dejara de ser una excusa?",
  ],
};

const PLANTILLAS_FUENTE: readonly string[] = [
  "«{doc}» dice: {cita} ¿Qué contradicción tuya queda al descubierto si tomas ese pasaje en serio?",
  "En «{doc}» se lee: {cita} ¿Qué pregunta incómoda te obliga a hacerte ese fragmento?",
  "El texto «{doc}» afirma: {cita} ¿A quién protege que tú no respondas a esa idea?",
];

const PLANTILLA_GENERICA: readonly string[] = [
  "«{doc}» dice: {cita} Tú afirmas: {voz} ¿Qué contradicción aparece cuando ambas frases se miran juntas?",
  "En «{doc}» se lee: {cita} ¿Qué parte de {voz} no resiste ese pasaje?",
  "El texto «{doc}» sostiene: {cita} ¿Qué tendrías que admitir para seguir diciendo {voz}?",
];

export type DialogueResult = {
  texto: string;
  citas: RagCitation[];
  hits: RagHit[];
};

function templateFor(discipline: Disciplina, turn: number): string {
  const list = PLANTILLAS[discipline.id] ?? PLANTILLA_GENERICA;
  return list[Math.abs(turn) % list.length] ?? PLANTILLA_GENERICA[0]!;
}

function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

function quoteFragment(quote: string): string {
  const trimmed = quote.trim().replace(/[.,;:]+$/, "");
  return /[?!…]$/.test(trimmed) ? `“${trimmed}”` : `“${trimmed}.”`;
}

function citationsFrom(hits: readonly RagHit[], query: string): RagCitation[] {
  return hits.slice(0, 2).map((hit) => ({
    docId: hit.chunk.docId,
    docName: hit.chunk.docName,
    quote: extractQuote(hit.chunk.text, query),
    score: Number(hit.score.toFixed(2)),
  }));
}

export function composeCriticalDialogue(
  utterance: string,
  discipline: Disciplina,
  hits: readonly RagHit[],
  turn = 0,
  previous?: string,
): DialogueResult {
  const voice = quoteFragment(trimTo(utterance, 140));

  if (hits.length === 0) {
    return { texto: pick(RESPUESTAS_CRITICAS, previous), citas: [], hits: [] };
  }

  const top = hits[0];
  if (!top) {
    return { texto: pick(RESPUESTAS_CRITICAS, previous), citas: [], hits: [] };
  }

  const query = `${utterance} ${discipline.nombre}`;
  const quote = extractQuote(top.chunk.text, query);
  const texto = fillTemplate(templateFor(discipline, turn), {
    doc: top.chunk.docName,
    cita: quoteFragment(quote),
    voz: voice,
  });

  return { texto, citas: citationsFrom(hits, query), hits: [...hits] };
}

export function composeFromSource(
  chunk: RagChunk,
  discipline: Disciplina,
  turn = 0,
): DialogueResult {
  const sentences = splitSentences(chunk.text);
  const sentence = sentences[Math.abs(turn) % Math.max(1, sentences.length)] ?? chunk.text;
  const quote = trimTo(sentence, 240);
  const template =
    PLANTILLAS_FUENTE[Math.abs(turn) % PLANTILLAS_FUENTE.length] ?? PLANTILLAS_FUENTE[0]!;
  const texto = fillTemplate(template, {
    doc: chunk.docName,
    cita: quoteFragment(quote),
    voz: discipline.nombre,
  });

  return {
    texto,
    citas: [
      {
        docId: chunk.docId,
        docName: chunk.docName,
        quote,
        score: 1,
      },
    ],
    hits: [{ chunk, score: 1, matchedTerms: [] }],
  };
}

export function corpusStats(documents: readonly RagDocument[]): CorpusStats {
  const active = documents.filter((document) => document.active);
  return {
    documents: documents.length,
    activeDocuments: active.length,
    chunks: active.reduce((total, document) => total + document.chunks.length, 0),
    chars: active.reduce((total, document) => total + document.chars, 0),
  };
}

export function activeChunks(documents: readonly RagDocument[]): RagChunk[] {
  return documents.filter((document) => document.active).flatMap((document) => document.chunks);
}
