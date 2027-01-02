// Stub for the panels this shop does not use (the Codo panel is the Vexis panel
// verbatim, and it asks for these on load). Always an empty, successful list.
import { setCors } from '../_lib/http.js';

const KEY = 'categories';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return res.status(200).json({ success: true, [KEY]: [] });
  return res.status(200).json({ success: true });
}
