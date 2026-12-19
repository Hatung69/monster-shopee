import { z } from 'zod';
import { ARMS } from '../src/content/weapons.ts';

const weapon = z
  .number()
  .int()
  .min(0)
  .max(ARMS.length - 1);
const room = z.string().regex(/^[A-Z2-9]{6}$/);
const token = z.string().uuid();
const key = z.enum([
  'a',
  'd',
  'w',
  's',
  ' ',
  'shift',
  'primary',
  'secondary',
  'q',
  'e',
  't',
  'r',
  'f',
  'g',
  'tab',
  'x',
]);
const down = z.strictObject({ kind: z.literal('down'), key });
const up = z.strictObject({ kind: z.literal('up'), key });
const wheel = z.strictObject({ kind: z.literal('wheel'), key: z.enum(['x', 'tab']), slot: weapon });
const clear = z.strictObject({ kind: z.literal('clear') });
const command = z.discriminatedUnion('kind', [down, up, wheel, clear]);
const seq = z.number().int().min(1).max(0xffffffff);
const held = z.strictObject({
  move: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
  w: z.boolean(),
  s: z.boolean(),
  shift: z.boolean(),
  primary: z.boolean(),
  secondary: z.boolean(),
});
const message = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('create'), weapon }),
  z.strictObject({ type: z.literal('join'), room, weapon, token: token.optional() }),
  z.strictObject({ type: z.literal('begin') }),
  z.strictObject({ type: z.literal('leave') }),
  z.strictObject({ type: z.literal('heartbeat') }),
  z.strictObject({
    type: z.literal('input'),
    command,
    seq: seq.optional(),
  }),
  z.strictObject({
    type: z.literal('controls'),
    seq,
    frame: z.number().int().nonnegative(),
    held,
    action: z.discriminatedUnion('kind', [down, wheel, clear]).optional(),
  }),
]);

export { message };
