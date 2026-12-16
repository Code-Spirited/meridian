import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as certificates from './certificates.service.js';

/** Certificates: your own list, and the public check page and PDF (by code). */
export const certificatesRouter = Router();

certificatesRouter.get('/me/certificates', requireAuth, async (req, res) => {
  res.json({ certificates: await certificates.listMine(req.user!.id as string) });
});

certificatesRouter.get('/certificates/:code', async (req, res) => {
  res.json({ certificate: await certificates.verify(String(req.params.code)) });
});

certificatesRouter.get('/certificates/:code/pdf', async (req, res) => {
  const { code, pdf } = await certificates.pdfFor(String(req.params.code));
  res.setHeader('Content-Type', 'application/pdf');
  // "attachment": the browser downloads it (with a sensible file name) instead of opening it.
  res.setHeader('Content-Disposition', `attachment; filename="meridian-certificate-${code}.pdf"`);
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.send(pdf);
});
