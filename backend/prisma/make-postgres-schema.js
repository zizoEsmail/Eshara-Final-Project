/**
 * Prisma can't switch database provider from an environment variable, so the production
 * (PostgreSQL) schema is generated from the one development schema — they never drift apart.
 *   npm run pg:schema   →  prisma/postgres/schema.prisma
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(dir, 'schema.prisma'), 'utf8');
if (!/provider\s*=\s*"sqlite"/.test(src)) throw new Error('expected provider = "sqlite" in prisma/schema.prisma');
const out = `// GENERATED from ../schema.prisma by make-postgres-schema.js — do not edit by hand.\n${src.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"')}`;
fs.mkdirSync(path.join(dir, 'postgres'), { recursive: true });
fs.writeFileSync(path.join(dir, 'postgres', 'schema.prisma'), out);
console.log('✔ wrote prisma/postgres/schema.prisma (provider = postgresql)');
