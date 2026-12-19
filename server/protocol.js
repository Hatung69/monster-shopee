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
const command = z.discriminatedUnion('kind', [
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
  z.strictObject({ type: z.literal('begin') }),
  z.strictObject({ type: z.literal('leave') }),
  z.strictObject({ type: z.literal('heartbeat') }),
  z.strictObject({
    type: z.literal('input'),
    command,
    seq: z.number().int().min(1).max(0xffffffff).optional(),
  }),
]);

export { message };
