import { z } from 'zod';
import { ARMS } from '../src/content/weapons.ts';
import { encounterIds } from '../src/content/encounters.ts';

const weapon = z
  .number()
  .int()
  .min(0)
  .max(ARMS.length - 1);
const room = z.string().regex(/^[A-Z2-9]{6}$/);
const token = z.string().uuid();
const sequence = z.number().int().min(1).max(0xffffffff);
const steering = z.strictObject({
  seq: sequence,
  a: z.boolean(),
  d: z.boolean(),
  shift: z.boolean(),
  lastDir: z.literal([-1, 0, 1]),
});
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
const command = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('aim'),
    x: z.number().min(-100000).max(100000),
    y: z.number().min(-100000).max(100000),
  }),
  z.strictObject({ kind: z.literal('down'), key }),
  z.strictObject({ kind: z.literal('up'), key }),
  z.strictObject({
    kind: z.literal('wheel'),
    key: z.enum(['x', 'tab']),
    slot: z
      .number()
      .int()
      .min(0)
      .max(ARMS.length - 1),
  }),
  z.strictObject({ kind: z.literal('clear') }),
]);
const message = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('create'), weapon }),
  z.strictObject({ type: z.literal('join'), room, weapon, token: token.optional() }),
  z.strictObject({ type: z.literal('begin'), encounterId: z.enum(encounterIds).optional() }),
  z.strictObject({ type: z.literal('leave') }),
  z.strictObject({ type: z.literal('heartbeat'), steering: steering.optional() }),
  z.strictObject({
    type: z.literal('input'),
    command,
    seq: sequence.optional(),
    steering: steering.optional(),
  }),
]);

export { message };
