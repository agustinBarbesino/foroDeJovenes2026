import { SEED_COURSE_SIZES, type Gender } from "./config";

export interface SeedProposal {
  id: number;
  title: string;
  description: string;
}

/** 14 propuestas reales del Foro de Jóvenes 2026. */
export const SEED_PROPOSALS: SeedProposal[] = [
  {
    id: 1,
    title: "Ludopatía en la secundaria",
    description:
      "Se trata de pensar cómo las apuestas digitales han afectado a las y los adolescentes, especialmente a quienes están en la escuela secundaria. ¿Cuántos adolescentes apuestan? ¿Cuáles son las condiciones que promueven y posibilitan las apuestas? ¿Qué problemas se derivan de eso? En este foro proponemos pensar en esta problemática.",
  },
  {
    id: 2,
    title: "Salud mental y alimentación",
    description:
      "Ya que no se suele hablar sobre alimentación y salud mental nos pareció importante pensar en estas cuestiones porque en la adolescencia definen nuestra manera de sentirnos y de relacionarnos. Tenemos que hablar de este tema y de cómo nos afecta, porque desde algo tan simple como ingerir un alimento se producen efectos sobre nuestra manera de sentirnos, vernos y relacionarnos.",
  },
  {
    id: 3,
    title: "Consumo problemático de pantallas en la adolescencia",
    description:
      "Sueño, falta de creatividad, procrastinación, falta de empatía, sedentarismo, inestabilidad emocional: estos problemas parecen relacionarse con que los y las adolescentes estamos demasiado tiempo frente a una pantalla. En este foro nos proponemos conversar sobre esta problemática que tiene escala global.",
  },
  {
    id: 4,
    title: "Ciberbullying en la escuela secundaria",
    description:
      "Este foro habla sobre las nuevas formas de relacionarnos a través de las redes sociales y los dispositivos digitales y hábitos que naturalizamos e implican violencias. Nos proponemos analizar este tema y pensar juntos cómo afrontarlo.",
  },
  {
    id: 5,
    title: "El celular en la adolescencia",
    description:
      "¿Cuánto tiempo utilizamos el celular las y los adolescentes? ¿Qué efectos está teniendo este uso? Este foro se propone analizar este tema, situándolo especialmente en la escuela secundaria.",
  },
  {
    id: 6,
    title: "Los celos y el paradigma del amor romántico en la adolescencia",
    description:
      "Las canciones de amor, las telenovelas, las series, las redes sociales, nos enseñan formas de relacionarnos que implican violencias. El paradigma del amor romántico dispone maneras de vincularnos que invisibilizan y naturalizan formas de violencia. Este foro propone analizar estas violencias y proponer nuevas formas de pensar los vínculos amorosos.",
  },
  {
    id: 7,
    title: "Amor propio y vínculos sexoafectivos",
    description:
      "La secundaria es la época de nuestras primeras relaciones sexoafectivas, en las cuales muchas veces pasan cosas que no nos gustan, nos afectan, nos marcan negativamente. ¿Cómo podemos aprender a vincularnos dejando afuera la violencia? Esta pregunta es el eje de este foro.",
  },
  {
    id: 8,
    title: "Los vínculos sexoafectivos en la época de las redes sociales",
    description:
      "¿Por qué estabas en línea a esa hora? ¿Te parece que está bien subir esa foto? ¿Por qué le diste me gusta a la publicación de esa persona? Nos proponemos en este foro hablar de cómo cambiaron las relaciones entre las y los adolescentes con las redes sociales: ¿cómo pensar, en este nuevo marco, la violencia de género en los vínculos sexoafectivos en la adolescencia?",
  },
  {
    id: 9,
    title: "Consumismo y Fast Fashion",
    description:
      "La moda, las tendencias y la publicidad nos invitan constantemente a consumir, pero ¿alguna vez nos detenemos a pensar qué impacto tienen nuestras elecciones? ¿El cambio depende de las grandes empresas, del Estado o de nosotros mismos? ¿Y si pequeños cambios en nuestra vida cotidiana fueran el comienzo de una gran transformación?",
  },
  {
    id: 10,
    title: "Adicciones en la adolescencia: consumo de vape",
    description:
      "En este espacio de debate, nos alejamos de los discursos moralizantes para debatir de igual a igual. ¿En qué medida influye la publicidad y la necesidad de pertenecer al grupo en nuestros consumos actuales? Nuestra idea es romper mitos y compartir herramientas que nos ayuden a fortalecer nuestra autonomía al momento de tomar decisiones.",
  },
  {
    id: 11,
    title: "Conflictos familiares",
    description:
      "¿Alguna vez sentiste que en tu casa parecen hablar idiomas totalmente distintos? En este espacio vas a descubrir que los choques y discusiones con tus viejos o hermanos no son un castigo ni significan que tu familia esté \"rota\", sino una oportunidad real para entender quién sos y construir tu propio camino.",
  },
  {
    id: 12,
    title: "Desensibilización a través de las redes sociales",
    description:
      "¡Desconectá del scroll, reconectá con lo real! ¿Alguna vez te pusiste a pensar cuántas situaciones violentas ves en tu pantalla antes de seguir deslizando como si nada? En un entorno donde las redes sociales están diseñadas para captar nuestra atención a cambio de dosis inmediatas de dopamina y donde el dolor ajeno rápidamente se convierte en entretenimiento pasajero, es fácil caer en la anestesia emocional. Debatimos entre todos para identificar herramientas que nos permitan salir del \"escrolleo\" infinito.",
  },
  {
    id: 13,
    title: "La discriminación y el racismo en nuestra cultura adolescente",
    description:
      "¡Pensamos entre totes cómo deconstruir creencias estigmatizantes de nuestra sociedad! ¿Con qué acciones cotidianas tendemos a invisibilizar a ciertas personas y qué consecuencias puede tener eso? ¿Alguna vez te preguntaste por qué si en 1810 la población afrodescendiente ascendía al 30% de la población, hoy llega solo al 0.7%? ¡Desnaturalizamos estereotipos para reconocer esa diversidad que tanto nos enriquece!",
  },
  {
    id: 14,
    title: "Relaciones amorosas en la adolescencia",
    description:
      "Del flechazo al ghosteo: ¿Qué hacemos con lo que sentimos? En esta época dominada por las redes sociales, donde predomina la fragilidad de los vínculos y la costumbre de descartar conexiones virtuales con la tecla delete, debatimos cómo reconocer nuestras emociones y prevenir dinámicas de amor \"tóxico\".",
  },
];

/** Cantidades de estudiantes no binaries y "prefiero no decir" por curso. */
export const NON_BINARY_COUNTS: Record<string, number> = {
  "1°A": 1,
  "1°B": 0,
  "2°A": 1,
  "2°B": 0,
  "3°A": 1,
  "3°B": 0,
  "5°MMO": 1,
  "5°IP": 1,
  "6°MMO": 1,
  "6°IP": 1,
  "7°MMO": 1,
  "7°IP": 0,
};

export const PREFER_NOT_SAY_COUNTS: Record<string, number> = {
  "1°A": 0,
  "1°B": 1,
  "2°A": 0,
  "2°B": 1,
  "3°A": 0,
  "3°B": 1,
  "5°MMO": 0,
  "5°IP": 1,
  "6°MMO": 1,
  "6°IP": 0,
  "7°MMO": 0,
  "7°IP": 0,
};

/** Proporción de mujeres entre los estudiantes binarios de cada curso. */
export const FEMALE_SHARE: Record<string, number> = {
  "1°A": 0.5,
  "1°B": 0.64, // desbalance estructural: más mujeres
  "2°A": 0.4, // desbalance estructural: más varones
  "2°B": 0.55,
  "3°A": 0.58,
  "3°B": 0.45,
  "5°MMO": 0.62,
  "5°IP": 0.48,
  "6°MMO": 0.52,
  "6°IP": 0.42,
  "7°MMO": 0.5,
  "7°IP": 0.55,
};

export type GenderPlan = Record<string, Gender[]>;

/** Construye la lista de géneros de cada curso y la mezcla de forma determinista. */
export function buildGenderPlan(random: () => number): GenderPlan {
  const plan: GenderPlan = {};

  for (const [courseId, size] of Object.entries(SEED_COURSE_SIZES)) {
    const nb = NON_BINARY_COUNTS[courseId] ?? 0;
    const pnd = PREFER_NOT_SAY_COUNTS[courseId] ?? 0;
    const binary = size - nb - pnd;
    const women = Math.round(binary * FEMALE_SHARE[courseId]);
    const genders: Gender[] = [
      ...Array<Gender>(women).fill("Femenino"),
      ...Array<Gender>(binary - women).fill("Masculino"),
      ...Array<Gender>(nb).fill("No binario"),
      ...Array<Gender>(pnd).fill("Prefiero no decir"),
    ];
    shuffle(genders, random);
    plan[courseId] = genders;
  }

  return plan;
}

function shuffle<T>(items: T[], random: () => number): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
}
