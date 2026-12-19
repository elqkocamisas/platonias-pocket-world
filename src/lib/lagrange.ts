export type Eje = {
  id: string;
  nombre: string;
  pregunta: string;
  color: string;
};

export const EJES: readonly Eje[] = [
  { id: "miedo", nombre: "Miedo", pregunta: "Cómo opera", color: "var(--chart-1)" },
  { id: "control", nombre: "Control", pregunta: "Quién ejerce", color: "var(--gold)" },
  { id: "salud", nombre: "Salud mental", pregunta: "Qué patologiza", color: "var(--chart-4)" },
  { id: "legitimidad", nombre: "Legitimidad", pregunta: "Quién define", color: "var(--chart-2)" },
  {
    id: "silencio",
    nombre: "Silencio",
    pregunta: "Qué se omite",
    color: "var(--chart-5)",
  },
  {
    id: "responsabilidad",
    nombre: "Responsabilidad",
    pregunta: "Cómo se distribuye",
    color: "var(--chart-3)",
  },
];

export type Pregunta = {
  eje: string;
  nivel: number;
  texto: string;
  tension: number;
};

export const BANCO_PREGUNTAS: readonly Pregunta[] = [
  {
    eje: "MIEDO",
    nivel: 2,
    texto: "¿A quién beneficia que tengas miedo de hacer esa pregunta?",
    tension: 90,
  },
  {
    eje: "CONTROL",
    nivel: 3,
    texto: "¿Qué norma sigues sin saber quién la escribió?",
    tension: 78,
  },
  {
    eje: "LEGITIMIDAD",
    nivel: 2,
    texto: "¿Quién tiene autoridad para decir qué es razonable aquí?",
    tension: 72,
  },
  {
    eje: "SILENCIO",
    nivel: 4,
    texto: "¿Qué callas para seguir siendo aceptado?",
    tension: 95,
  },
  {
    eje: "SALUD MENTAL",
    nivel: 2,
    texto: "¿Qué reacción tuya han convertido en síntoma?",
    tension: 84,
  },
  {
    eje: "RESPONSABILIDAD",
    nivel: 3,
    texto: "¿De quién es la culpa que cargas y no te corresponde?",
    tension: 80,
  },
];

export type Disciplina = {
  id: string;
  nombre: string;
  ambito: string;
  descripcion: string;
  dificultad: string;
  tension: string;
  reglas: readonly string[];
};

export const DISCIPLINAS: readonly Disciplina[] = [
  {
    id: "miedo",
    nombre: "Miedo y poder",
    ambito: "psicología social",
    descripcion:
      "Cómo el miedo organiza la obediencia, qué intereses sostiene y qué alternativas de acción abre.",
    dificultad: "1-3",
    tension: "30%-80%",
    reglas: ["Exige evidencia", "No tolera vaguedad", "Exige practicidad", "Acepta emocional"],
  },
  {
    id: "control",
    nombre: "Control y obediencia",
    ambito: "sociología",
    descripcion:
      "Quién ejerce el control, con qué instrumentos y a qué coste para quien lo obedece.",
    dificultad: "2-4",
    tension: "40%-85%",
    reglas: ["Exige evidencia", "No tolera vaguedad", "Exige practicidad"],
  },
  {
    id: "legitimidad",
    nombre: "Legitimidad y autoridad",
    ambito: "instituciones",
    descripcion: "Cómo una institución convierte la obediencia en algo que parece natural.",
    dificultad: "2-4",
    tension: "35%-75%",
    reglas: ["Exige evidencia", "No tolera vaguedad", "Acepta emocional"],
  },
  {
    id: "salud",
    nombre: "Salud mental y etiquetas",
    ambito: "psicología clínica",
    descripcion: "Qué se patologiza, qué se normaliza y quién decide la frontera.",
    dificultad: "3-5",
    tension: "50%-90%",
    reglas: ["Exige evidencia", "No tolera vaguedad", "Acepta emocional"],
  },
  {
    id: "silencio",
    nombre: "Silencio y comunicación",
    ambito: "comunicación",
    descripcion: "Lo que no se dice sostiene lo que se dice: mapas de omisiones y sus efectos.",
    dificultad: "1-3",
    tension: "30%-70%",
    reglas: ["No tolera vaguedad", "Exige practicidad", "Acepta emocional"],
  },
  {
    id: "responsabilidad",
    nombre: "Responsabilidad y decisión",
    ambito: "conducta",
    descripcion: "Cómo se reparte la culpa, qué decisiones dependen de ti y cuáles no.",
    dificultad: "2-4",
    tension: "40%-80%",
    reglas: ["Exige evidencia", "Exige practicidad", "No tolera vaguedad"],
  },
];

const DISCIPLINA_BY_ID = new Map(DISCIPLINAS.map((disciplina) => [disciplina.id, disciplina]));

export function disciplineLabel(id: string): string {
  if (id === "__academia__") return "Academia";
  return DISCIPLINA_BY_ID.get(id)?.nombre ?? id;
}

export function cleanDisciplineName(name: string): string {
  return (
    name.replace(/^filosof[ií]a\s+(cr[ií]tica\s+)?(de\s+la\s+|del\s+|de\s+)?/i, "").trim() || name
  );
}

export function normalizeDisciplineRow<
  T extends { id: string; name: string; scope: string; description: string },
>(row: T): T {
  const known = DISCIPLINA_BY_ID.get(row.id);
  return {
    ...row,
    name: known?.nombre ?? cleanDisciplineName(row.name),
    scope: known?.ambito ?? row.scope,
    description: known?.descripcion ?? row.description,
  };
}

export const RESPUESTAS_CRITICAS: readonly string[] = [
  "¿Qué tendrías que admitir para que eso que dices fuera falso?",
  "¿Quién te enseñó esa categoría y qué gana con que la sigas usando?",
  "Si lo aplicaras a la persona que más poder tiene cerca de ti, ¿seguiría siendo verdad?",
  "¿Eso lo piensas o lo repites? Describe la primera vez que lo creíste.",
  "¿Qué te costaría dejar de decirlo en voz alta?",
  "¿A quién protege exactamente esa explicación?",
  "¿Qué parte del problema desaparece si dejas de llamarse así?",
];

export function pick<T>(arr: readonly T[], not?: T): T {
  for (let i = 0; i < arr.length * 4; i++) {
    const candidate = arr[Math.floor(Math.random() * arr.length)];
    if (candidate !== undefined && candidate !== not) return candidate;
  }
  const first = arr[0];
  if (first === undefined) throw new Error("pick() necesita una lista no vacía");
  return first;
}
