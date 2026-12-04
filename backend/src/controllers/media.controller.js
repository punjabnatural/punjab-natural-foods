import { getStoredImage } from '../services/image-storage.service.js';
import { HttpError } from '../utils/helpers.js';

export async function getImage(request, reply) {
  const image = await getStoredImage(request.params.id);
  if (!image) throw new HttpError(404, 'Image not found');
  reply
    .header('Content-Type', image.content_type)
    .header('Cache-Control', 'public, max-age=31536000, immutable')
    .header('X-Content-Type-Options', 'nosniff');
  return reply.send(image.data);
}
