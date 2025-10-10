import { Point } from '../types';

/**
 * Solves a system of linear equations Ax=b using Gaussian elimination.
 * @param A The matrix A.
 * @param b The vector b.
 * @returns The solution vector x.
 */
function solve(A: number[][], b: number[]): number[] {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    let maxEl = Math.abs(A[i][i]);
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > maxEl) {
        maxEl = Math.abs(A[k][i]);
        maxRow = k;
      }
    }

    for (let k = i; k < n; k++) {
      [A[maxRow][k], A[i][k]] = [A[i][k], A[maxRow][k]];
    }
    [b[maxRow], b[i]] = [b[i], b[maxRow]];

    for (let k = i + 1; k < n; k++) {
      const c = -A[k][i] / A[i][i];
      for (let j = i; j < n; j++) {
        if (i === j) {
          A[k][j] = 0;
        } else {
          A[k][j] += c * A[i][j];
        }
      }
      b[k] += c * b[i];
    }
  }

  const x: number[] = new Array(n);
  for (let i = n - 1; i > -1; i--) {
    x[i] = b[i] / A[i][i];
    for (let k = i - 1; k > -1; k--) {
      b[k] -= A[k][i] * x[i];
    }
  }
  return x;
}

/**
 * Calculates the perspective transform matrix from source to destination points.
 * @param src The four source points.
 * @param dst The four destination points.
 * @returns The 3x3 perspective transform matrix as a flat array of 9 numbers, or null if not possible.
 */
export const getPerspectiveTransform = (src: Point[], dst: Point[]): number[] | null => {
  if (src.length !== 4 || dst.length !== 4) return null;

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    A.push([src[i].x, src[i].y, 1, 0, 0, 0, -src[i].x * dst[i].x, -src[i].y * dst[i].x]);
    b.push(dst[i].x);
    A.push([0, 0, 0, src[i].x, src[i].y, 1, -src[i].x * dst[i].y, -src[i].y * dst[i].y]);
    b.push(dst[i].y);
  }

  try {
    const h = solve(A, b);
    h.push(1); // h33 is 1
    return h;
  } catch(e) {
    console.error("Could not solve for perspective matrix:", e);
    return null;
  }
};

/**
 * Applies the perspective transform matrix as a CSS matrix3d style.
 * @param h The perspective transform matrix (flat array of 9 numbers).
 * @returns A style object for CSS transform.
 */
export const applyPerspectiveTransform = (h: number[]): { transform: string, transformOrigin: string } => {
  const [h11, h12, h13, h21, h22, h23, h31, h32, h33] = h;
  const matrix3d = [
    h11, h21, 0, h31,
    h12, h22, 0, h32,
    0,   0,   1, 0,
    h13, h23, 0, h33,
  ].join(',');

  return {
    transform: `matrix3d(${matrix3d})`,
    transformOrigin: '0 0',
  };
};