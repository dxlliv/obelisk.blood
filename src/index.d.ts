export * from './primitives.js'
import type { Primitive } from './primitives.js'
export class Point {
  x: number
  y: number
  constructor(x?: number, y?: number)
}
export class Point3D extends Point {
  z: number
  constructor(x?: number, y?: number, z?: number)
}
export class CubeDimension {
  x: number
  y: number
  z: number
  constructor(x: number, y?: number, z?: number)
}
export class CubeColor {
  sideX: number
  sideY: number
  top: number
  bottom: number
  border: number
  constructor(sideX: number, sideY: number, top: number, bottom?: number, border?: number)
}
export class Cube {
  dimension: CubeDimension
  color: CubeColor
  constructor(dimension: CubeDimension, color: CubeColor)
}
export class PixelView {
  static create(
    canvas: HTMLCanvasElement,
    origin?: Point,
    options?: { wasmUrl?: string | URL; backend?: 'auto' | 'canvas' | 'webgpu' },
  ): Promise<PixelView>
  readonly backend: 'canvas' | 'webgpu'
  readonly presentationNote: string | null
  clear(): void
  renderObject(object: Cube | Primitive, position?: Point3D): void
  renderGrid(rows: number, columns: number, spacing: number, ink?: string, spacingY?: number): void
  flush(): void
  destroy(): void
}
export function drawBloodMark(
  view: PixelView,
  options?: { unit?: number; radius?: number; levels?: number; color?: CubeColor },
): number
