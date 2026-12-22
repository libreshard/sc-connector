// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// Protocol Buffers wire format, decoded and encoded from a plain schema (schema.mjs), so the
// connector needs no library: a connector page has no npm, and this stays small enough to read.
//
// A schema is { messages: { Name: { number: [name, type, flags] } }, enums: { Name: { value: 'NAME' } } }.
// `type` is a scalar (double, float, int32, int64, uint32, uint64, sint32, sint64, fixed32, fixed64,
// sfixed32, sfixed64, bool, string, bytes) or the name of a message or an enum. `flags` has "r" for
// a repeated field. Decoding gives plain objects with the proto's field names; a field that wasn't
// sent is missing (proto3 sends no default values, so a missing bool is false and a missing number 0).
// 64-bit numbers become JavaScript numbers (exact up to 2^53, plenty for sequences and times).

const VARINT = 0;
const I64 = 1;
const LEN = 2;
const I32 = 5;

const SCALARS = new Set(['double', 'float', 'int32', 'int64', 'uint32', 'uint64', 'sint32', 'sint64', 'fixed32', 'fixed64', 'sfixed32', 'sfixed64', 'bool', 'string', 'bytes']);
const PACKABLE = new Set([...SCALARS].filter((t) => t !== 'string' && t !== 'bytes'));
const TWO_32 = 2 ** 32;

export class WireError extends Error {}

const utf8 = new TextDecoder('utf-8');
const toUtf8 = new TextEncoder();

function reader(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 0;
  const need = (n) => { if (pos + n > bytes.length) throw new WireError('Truncated message'); };
  const r = {
    get pos() { return pos; },
    get end() { return bytes.length; },
    // A varint as its two unsigned 32-bit halves [lo, hi]: exact, even for a negative int64's ten
    // bytes, which a single number can't hold
    varint64() {
      let lo = 0;
      let hi = 0;
      for (let i = 0; i < 10; i++) {
        need(1);
        const b = bytes[pos++];
        if (i < 4) lo |= (b & 0x7f) << (7 * i);
        else if (i === 4) { lo |= (b & 0x0f) << 28; hi |= (b & 0x7f) >> 4; } else hi |= (b & 0x7f) << (7 * i - 32);
        if (b < 0x80) return [lo >>> 0, hi >>> 0];
      }
      throw new WireError('Varint too long');
    },
    // An unsigned varint as a number (keys and lengths)
    varint() { return unsigned64(r.varint64()); },
    fixed32() { need(4); const v = view.getUint32(pos, true); pos += 4; return v; },
    fixed64() { need(8); const lo = view.getUint32(pos, true); const hi = view.getUint32(pos + 4, true); pos += 8; return [lo, hi]; },
    float() { need(4); const v = view.getFloat32(pos, true); pos += 4; return v; },
    double() { need(8); const v = view.getFloat64(pos, true); pos += 8; return v; },
    bytes(n) { need(n); const v = bytes.subarray(pos, pos + n); pos += n; return v; },
    skip(wire) {
      if (wire === VARINT) r.varint();
      else if (wire === I64) { need(8); pos += 8; } else if (wire === LEN) { const n = r.varint(); need(n); pos += n; } else if (wire === I32) { need(4); pos += 4; } else throw new WireError(`Unsupported wire type ${wire}`);
    },
  };
  return r;
}

// 64-bit integers from their halves; negatives are two's complement (an int32 too, sign-extended)
const unsigned64 = ([lo, hi]) => hi * TWO_32 + lo;
const signed64 = ([lo, hi]) => (hi & 0x80000000 ? -(((~hi) >>> 0) * TWO_32 + ((~lo) >>> 0) + 1) : hi * TWO_32 + lo);
const unzigzag64 = ([lo, hi]) => {
  const m = -(lo & 1);
  return signed64([(((lo >>> 1) | (hi << 31)) ^ m) >>> 0, ((hi >>> 1) ^ m) >>> 0]);
};

function readScalar(r, type) {
  switch (type) {
    case 'int32': return r.varint64()[0] | 0;
    case 'int64': return signed64(r.varint64());
    case 'uint32': return r.varint64()[0];
    case 'uint64': return unsigned64(r.varint64());
    case 'sint32': { const lo = r.varint64()[0]; return (lo >>> 1) ^ -(lo & 1); }
    case 'sint64': return unzigzag64(r.varint64());
    case 'bool': { const [lo, hi] = r.varint64(); return lo !== 0 || hi !== 0; }
    case 'fixed32': return r.fixed32();
    case 'sfixed32': return r.fixed32() | 0;
    case 'fixed64': return unsigned64(r.fixed64());
    case 'sfixed64': return signed64(r.fixed64());
    case 'float': return r.float();
    case 'double': return r.double();
    default: throw new WireError(`Unknown scalar ${type}`);
  }
}

const wireOf = (type) => (type === 'double' || type === 'fixed64' || type === 'sfixed64' ? I64 : type === 'float' || type === 'fixed32' || type === 'sfixed32' ? I32 : VARINT);

// Decodes `bytes` (a Uint8Array) as the message `name` of `schema`
export function decode(schema, name, bytes, depth = 0) {
  const fields = schema.messages[name];
  if (!fields) throw new WireError(`Unknown message ${name}`);
  if (depth > 32) throw new WireError('Message nested too deep');
  const r = reader(bytes);
  const out = {};
  while (r.pos < r.end) {
    const key = r.varint();
    const number = Math.floor(key / 8);
    const wire = key % 8;
    const f = fields[number];
    if (!f) { r.skip(wire); continue; }
    const [field, type, flags = ''] = f;
    const repeated = flags.includes('r');
    const isEnum = !!schema.enums[type];
    const values = [];
    if (schema.messages[type]) {
      if (wire !== LEN) throw new WireError(`${name}.${field}: wrong wire type`);
      values.push(decode(schema, type, r.bytes(r.varint()), depth + 1));
    } else if (type === 'string' || type === 'bytes') {
      if (wire !== LEN) throw new WireError(`${name}.${field}: wrong wire type`);
      const b = r.bytes(r.varint());
      values.push(type === 'string' ? utf8.decode(b) : b.slice());
    } else {
      const scalar = isEnum ? 'int32' : type;
      if (wire === LEN && (PACKABLE.has(scalar))) {
        // A packed run of numbers
        const inner = reader(r.bytes(r.varint()));
        while (inner.pos < inner.end) values.push(readScalar(inner, scalar));
      } else {
        if (wire !== wireOf(scalar)) throw new WireError(`${name}.${field}: wrong wire type`);
        values.push(readScalar(r, scalar));
      }
      if (isEnum) for (let i = 0; i < values.length; i++) values[i] = schema.enums[type][values[i]] ?? values[i];
    }
    if (repeated) (out[field] = out[field] || []).push(...values);
    // A message sent in pieces is merged; for anything else the last value wins
    else if (schema.messages[type] && out[field]) out[field] = mergeMessages(out[field], values[values.length - 1]);
    else out[field] = values[values.length - 1];
  }
  return out;
}

function mergeMessages(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (Array.isArray(v) && Array.isArray(out[k])) out[k] = [...out[k], ...v];
    else if (v && typeof v === 'object' && !(v instanceof Uint8Array) && out[k] && typeof out[k] === 'object') out[k] = mergeMessages(out[k], v);
    else out[k] = v;
  }
  return out;
}

/* ---------- Encoding (for requests: small messages) ---------- */

// An integer as two unsigned 32-bit halves [lo, hi], a negative one in two's complement
function halves(n) {
  const m = Math.abs(n);
  let lo = (m % TWO_32) >>> 0;
  let hi = Math.floor(m / TWO_32) >>> 0;
  if (n < 0) { lo = (~lo + 1) >>> 0; hi = (~hi + (lo === 0 ? 1 : 0)) >>> 0; }
  return [lo, hi];
}

// Zigzag (sint32, sint64): 0, -1, 1, -2… as 0, 1, 2, 3…
function zigzag(n) {
  const [lo, hi] = halves(n);
  const m = n < 0 ? -1 : 0;
  return [((lo << 1) ^ m) >>> 0, (((hi << 1) | (lo >>> 31)) ^ m) >>> 0];
}

// A varint from its halves; a negative int32/int64 takes ten bytes
const varintBytes = (n, out) => varintHalves(halves(n), out);
function varintHalves([lo, hi], out) {
  while (hi || lo > 127) { out.push((lo & 0x7f) | 0x80); lo = ((lo >>> 7) | (hi << 25)) >>> 0; hi >>>= 7; }
  out.push(lo);
}

// Encodes `value` (an object with the proto's field names) as the message `name` of `schema`.
// Numbers, bools, strings, enums (by name or number), bytes and nested messages; repeated numbers
// are packed. Returns a Uint8Array.
export function encode(schema, name, value) {
  const fields = schema.messages[name];
  if (!fields) throw new WireError(`Unknown message ${name}`);
  const out = [];
  for (const [number, [field, type, flags = '']] of Object.entries(fields)) {
    const v = value[field];
    if (v === undefined || v === null) continue;
    const list = flags.includes('r') ? v : [v];
    const key = (wire) => varintBytes(Number(number) * 8 + wire, out);
    const enumValue = (x) => {
      if (typeof x === 'number') return x;
      const found = Object.entries(schema.enums[type]).find(([, n]) => n === x);
      if (!found) throw new WireError(`${name}.${field}: unknown value ${x}`);
      return Number(found[0]);
    };
    if (schema.messages[type]) {
      for (const m of list) { const b = encode(schema, type, m); key(LEN); varintBytes(b.length, out); out.push(...b); }
    } else if (type === 'string' || type === 'bytes') {
      for (const s of list) { const b = type === 'string' ? toUtf8.encode(String(s)) : s; key(LEN); varintBytes(b.length, out); out.push(...b); }
    } else {
      const scalar = schema.enums[type] ? 'int32' : type;
      const one = (x, buf) => {
        const n = schema.enums[type] ? enumValue(x) : x;
        if (scalar === 'bool') return varintBytes(n ? 1 : 0, buf);
        if (scalar === 'sint32' || scalar === 'sint64') return varintHalves(zigzag(n), buf);
        if (wireOf(scalar) === VARINT) return varintBytes(n, buf);
        const b = new Uint8Array(wireOf(scalar) === I64 ? 8 : 4);
        const view = new DataView(b.buffer);
        if (scalar === 'float') view.setFloat32(0, n, true);
        else if (scalar === 'double') view.setFloat64(0, n, true);
        else if (wireOf(scalar) === I32) view.setUint32(0, n >>> 0, true);
        else { const [lo, hi] = halves(n); view.setUint32(0, lo, true); view.setUint32(4, hi, true); }
        buf.push(...b);
      };
      if (flags.includes('r')) {
        const packed = [];
        for (const x of list) one(x, packed);
        key(LEN); varintBytes(packed.length, out); out.push(...packed);
      } else {
        key(wireOf(scalar)); one(v, out);
      }
    }
  }
  return new Uint8Array(out);
}
