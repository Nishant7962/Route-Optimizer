import { Router } from 'express';
import { requireAuth } from '../core/auth.js';
import { geocode, reverseGeocode } from '../services/geocoder.js';

const router = Router();

// GET /geocode?address=string
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { address } = req.query;
    if (!address) return res.status(422).json({ error: 'address query param required', code: 'VALIDATION_ERROR', details: {} });
    const result = await geocode(String(address));
    res.json(result);
  } catch (err) { next(err); }
});

export default router;

export const reverseGeocodeRouter = Router();

// GET /reverse-geocode?lat=float&lng=float
reverseGeocodeRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(422).json({ error: 'lat and lng must be numbers', code: 'VALIDATION_ERROR', details: {} });
    }
    const result = await reverseGeocode(lat, lng);
    res.json(result);
  } catch (err) { next(err); }
});
