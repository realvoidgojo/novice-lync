import { Request, Response } from 'express';
import { validateCertificate } from '../services/certificationValidator.service.js';
import { isUrlSafe } from '../utils/urlValidator.js';

export const validateCertificateHandler = async (req: Request, res: Response) => {
  try {
    const { certificateUrl, claimedName } = req.body;

    if (!certificateUrl || !claimedName) {
      return res.status(400).json({ error: 'certificateUrl and claimedName are required' });
    }

    console.log(`[DEBUG] Received validation request for ${claimedName} - ${certificateUrl}`);

    // 1. Safe Browsing Check
    const isSafe = await isUrlSafe(certificateUrl);
    if (!isSafe) {
      console.warn(`[DEBUG] URL flagged as malicious: ${certificateUrl}`);
      return res.status(400).json({ 
        error: 'The verification URL provided is flagged as malicious by Google Safe Browsing.' 
      });
    }

    // 2. Perform Validation
    const result = await validateCertificate(certificateUrl, claimedName);

    console.log(`[DEBUG] Validation completed in ${result.processingTimeMs}ms. Valid: ${result.isValid}`);

    return res.status(200).json(result);
  } catch (error) {
    console.error(`[DEBUG] Controller error in validateCertificateHandler:`, error);
    return res.status(500).json({ error: 'Internal Server Error during validation' });
  }
};
