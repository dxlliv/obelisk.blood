const axis = (n) => {
  if (!Number.isInteger(n) || n < 1 || n > 128)
    throw new RangeError('Axis must be an integer from 1 to 128')
  return n
}
export class BrickDimension {
  constructor(x, y = x, z = Math.max(1, Math.round(Math.min(x, y) / 3))) {
    this.x = axis(x)
    this.y = axis(y)
    this.z = axis(z)
  }
}
export class PyramidDimension {
  constructor(size, tall = false) {
    this.x = axis(size)
    this.y = size
    this.z = tall ? size * 2 : size
    this.tall = tall
  }
}
export class SlopeDimension {
  constructor(x, y = x) {
    this.x = axis(x)
    this.y = axis(y)
    this.z = Math.max(x, y)
  }
}
export class SideXDimension {
  constructor(x, z = x) {
    this.x = axis(x)
    this.z = axis(z)
  }
}
export class SideYDimension {
  constructor(y, z = y) {
    this.y = axis(y)
    this.z = axis(z)
  }
}
export class LineXDimension {
  constructor(x) {
    this.x = axis(x)
  }
}
export class LineYDimension {
  constructor(y) {
    this.y = axis(y)
  }
}
export class LineZDimension {
  constructor(z) {
    this.z = axis(z)
  }
}
export class LineColor {
  constructor(color = 0xffffff) {
    this.color = color & 0xffffff
  }
}
export class SideColor {
  constructor(color = 0xffffff) {
    this.color = color & 0xffffff
  }
}
export class PyramidColor {
  constructor(left, right, border = 0) {
    this.left = left & 0xffffff
    this.right = right & 0xffffff
    this.border = border & 0xffffff
  }
}
export class SlopeColor extends PyramidColor {
  constructor(left, right, top, border = 0) {
    super(left, right, border)
    this.top = top & 0xffffff
  }
}
class Shape {
  constructor(dimension, color) {
    this.dimension = dimension
    this.color = color
  }
}
export class Brick extends Shape {
  kind = 'brick'
}
export class Pyramid extends Shape {
  kind = 'pyramid'
}
export class SlopeNorth extends Shape {
  kind = 'north'
}
export class SlopeEast extends Shape {
  kind = 'east'
}
export class SlopeSouth extends Shape {
  kind = 'south'
}
export class SlopeWest extends Shape {
  kind = 'west'
}
export class SideX extends Shape {
  kind = 'sideX'
}
export class SideY extends Shape {
  kind = 'sideY'
}
export class LineX extends Shape {
  kind = 'lineX'
}
export class LineY extends Shape {
  kind = 'lineY'
}
export class LineZ extends Shape {
  kind = 'lineZ'
}

export function geometry(shape) {
  const d = shape.dimension,
    c = shape.color
  const w = d.x || 0,
    l = d.y || 0,
    h = d.z || 0
  const A = [0, 0, 0],
    B = [w, 0, 0],
    C = [w, l, 0],
    D = [0, l, 0]
  const at = (p, z) => [p[0], p[1], z]
  if (shape.kind === 'brick')
    return [
      { points: [B, C, at(C, h), at(B, h)], color: c.sideX ?? c.left },
      { points: [C, D, at(D, h), at(C, h)], color: c.sideY ?? c.right },
      { points: [at(A, h), at(B, h), at(C, h), at(D, h)], color: c.top ?? c.color },
    ]
  if (shape.kind === 'sideX') return [{ points: [A, B, at(B, h), at(A, h)], color: c.color }]
  if (shape.kind === 'sideY') return [{ points: [A, D, at(D, h), at(A, h)], color: c.color }]
  if (shape.kind === 'pyramid') {
    const tip = [w / 2, l / 2, h]
    return [
      { points: [B, C, tip], color: c.left },
      { points: [C, D, tip], color: c.right },
    ]
  }
  const heights = {
    north: [h, h, 0, 0],
    east: [0, h, h, 0],
    south: [0, 0, h, h],
    west: [h, 0, 0, h],
  }[shape.kind]
  if (!heights) return []
  const [a, b, cc, dd] = [A, B, C, D].map((p, i) => at(p, heights[i]))
  return [
    { points: [B, C, cc, b], color: c.left },
    { points: [C, D, dd, cc], color: c.right },
    { points: [a, b, cc, dd], color: c.top },
  ]
}
