/** Every combination of the four fields that say with what authority a passage teaches: 3 x 2 x 3 x 4 = 72. */
export interface Combination { register: string; intent: string; object?: string; assent: string }

const REGISTERS = ['extraordinary', 'ordinary-universal', 'authentic-ordinary'];
const INTENTS = ['definitive', 'non-definitive'];
const OBJECTS = [undefined, 'revealed', 'secondary'];
const ASSENTS = ['fides-divina-et-catholica', 'fides-ecclesiastica', 'religiosum-obsequium', 'prudential'];

export const COMBINATIONS: Combination[] = REGISTERS.flatMap((register) =>
  INTENTS.flatMap((intent) =>
    OBJECTS.flatMap((object) =>
      ASSENTS.map((assent) => ({ register, intent, ...(object === undefined ? {} : { object }), assent })))));

/** The six that SCHEMA.md and the register definitions of the README allow, in the order of COMBINATIONS. */
export const COHERENT: Combination[] = [
  { register: 'extraordinary', intent: 'definitive', object: 'revealed', assent: 'fides-divina-et-catholica' },
  { register: 'extraordinary', intent: 'definitive', object: 'secondary', assent: 'fides-ecclesiastica' },
  { register: 'ordinary-universal', intent: 'definitive', object: 'revealed', assent: 'fides-divina-et-catholica' },
  { register: 'ordinary-universal', intent: 'definitive', object: 'secondary', assent: 'fides-ecclesiastica' },
  { register: 'authentic-ordinary', intent: 'non-definitive', assent: 'religiosum-obsequium' },
  { register: 'authentic-ordinary', intent: 'non-definitive', assent: 'prudential' },
];
