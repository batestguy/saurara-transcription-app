// Makes an access code for one NGO, or switches one off. Prints the command to run; the code is shown once.
//   node app/helper-online/codes.mjs "Name of the NGO" 2.50      (2.50 = the most it may ever spend, in USD)
import { createHash, randomInt } from 'node:crypto';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // none that look alike
export const make = () => Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
export const id = (code) => createHash('sha256').update(code).digest('hex');
export const sql = (code, name, usd) => `INSERT INTO codes (id, name, max_usd) VALUES ('${id(code)}', '${name.replace(/'/g, "''")}', ${Number(usd)})`;

if (process.argv[1]?.endsWith('codes.mjs')) {
  const [name, usd] = process.argv.slice(2);
  if (!name || !(Number(usd) > 0)) { console.error('Give a name and a limit in USD.'); process.exit(1); }
  const code = make();
  console.log(JSON.stringify({ code: code.match(/.{4}/g).join('-'), sql: sql(code, name, usd) }));
}
