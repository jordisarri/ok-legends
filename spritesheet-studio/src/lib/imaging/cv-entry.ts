// opencv.js exporta un `then`: si el carreguéssim amb `await import('@techstark/opencv-js')`
// el navegador el prendria per una promesa. Aquest mòdul intermedi el tanca dins d'un objecte.
import cvModule from '@techstark/opencv-js';

export function getCv(): { cv: unknown } {
  return { cv: cvModule };
}
