export class BrickDimension {
  x: number
  y: number
  z: number
  constructor(x: number, y?: number, z?: number)
}
export class PyramidDimension {
  x: number
  y: number
  z: number
  tall: boolean
  constructor(size: number, tall?: boolean)
}
export class SlopeDimension {
  x: number
  y: number
  z: number
  constructor(x: number, y?: number)
}
export class SideXDimension {
  x: number
  z: number
  constructor(x: number, z?: number)
}
export class SideYDimension {
  y: number
  z: number
  constructor(y: number, z?: number)
}
export class LineXDimension {
  x: number
  constructor(x: number)
}
export class LineYDimension {
  y: number
  constructor(y: number)
}
export class LineZDimension {
  z: number
  constructor(z: number)
}
export class LineColor {
  color: number
  constructor(color?: number)
}
export class SideColor {
  color: number
  constructor(color?: number)
}
export class PyramidColor {
  left: number
  right: number
  border: number
  constructor(left: number, right: number, border?: number)
}
export class SlopeColor extends PyramidColor {
  top: number
  constructor(left: number, right: number, top: number, border?: number)
}
export class Brick {
  kind: 'brick'
  dimension: BrickDimension
  color: import('./index.js').CubeColor
  constructor(dimension: BrickDimension, color: import('./index.js').CubeColor)
}
export class Pyramid {
  kind: 'pyramid'
  dimension: PyramidDimension
  color: PyramidColor
  constructor(dimension: PyramidDimension, color: PyramidColor)
}
export class SlopeNorth {
  kind: 'north'
  dimension: SlopeDimension
  color: SlopeColor
  constructor(dimension: SlopeDimension, color: SlopeColor)
}
export class SlopeEast {
  kind: 'east'
  dimension: SlopeDimension
  color: SlopeColor
  constructor(dimension: SlopeDimension, color: SlopeColor)
}
export class SlopeSouth {
  kind: 'south'
  dimension: SlopeDimension
  color: SlopeColor
  constructor(dimension: SlopeDimension, color: SlopeColor)
}
export class SlopeWest {
  kind: 'west'
  dimension: SlopeDimension
  color: SlopeColor
  constructor(dimension: SlopeDimension, color: SlopeColor)
}
export class SideX {
  kind: 'sideX'
  dimension: SideXDimension
  color: SideColor
  constructor(dimension: SideXDimension, color: SideColor)
}
export class SideY {
  kind: 'sideY'
  dimension: SideYDimension
  color: SideColor
  constructor(dimension: SideYDimension, color: SideColor)
}
export class LineX {
  kind: 'lineX'
  dimension: LineXDimension
  color: LineColor
  constructor(dimension: LineXDimension, color: LineColor)
}
export class LineY {
  kind: 'lineY'
  dimension: LineYDimension
  color: LineColor
  constructor(dimension: LineYDimension, color: LineColor)
}
export class LineZ {
  kind: 'lineZ'
  dimension: LineZDimension
  color: LineColor
  constructor(dimension: LineZDimension, color: LineColor)
}
export type Primitive =
  | Brick
  | Pyramid
  | SlopeNorth
  | SlopeEast
  | SlopeSouth
  | SlopeWest
  | SideX
  | SideY
  | LineX
  | LineY
  | LineZ
export function geometry(shape: Primitive): { points: number[][]; color: number }[]
