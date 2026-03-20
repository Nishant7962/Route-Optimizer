import axios from 'axios';
import crypto from 'crypto';
import { getRedis } from '../core/redis.js';
import { config } from '../core/config.js';
import { AppError } from '../middleware/errorHandler.js';

function cacheKey(address) {
  return `geocode:${crypto.createHash('md5').update(address.toLowerCase()).digest('hex')}`;
}

export async function geocode(address) {
  const redis = getRedis();
  const key = cacheKey(address);
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const resp = await axios.get('https://nominatim.openstreetmap.org/search', {
    params: { q: address, format: 'json', limit: 1, addressdetails: 1 },
    headers: { 'User-Agent': config.NOMINATIM_USER_AGENT },
    timeout: 10000,
  });

  if (!resp.data || resp.data.length === 0) {
    throw new AppError('Address not found', 404, 'GEOCODE_NOT_FOUND');
  }

  const place = resp.data[0];
  const result = {
    address,
    lat: parseFloat(place.lat),
    lng: parseFloat(place.lon),
    formattedAddress: place.display_name,
  };

  await redis.set(key, JSON.stringify(result), 'EX', 86400);
  return result;
}

export async function reverseGeocode(lat, lng) {
  const redis = getRedis();
  const key = `rgeocode:${lat.toFixed(4)}:${lng.toFixed(4)}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const resp = await axios.get('https://nominatim.openstreetmap.org/reverse', {
    params: { lat, lon: lng, format: 'json' },
    headers: { 'User-Agent': config.NOMINATIM_USER_AGENT },
    timeout: 10000,
  });

  if (!resp.data || resp.data.error) {
    throw new AppError('Coordinates not found', 404, 'GEOCODE_NOT_FOUND');
  }

  const result = {
    address: resp.data.display_name,
    lat,
    lng,
  };

  await redis.set(key, JSON.stringify(result), 'EX', 86400);
  return result;
}
