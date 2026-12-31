import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Brick,
  BrickDimension,
  CubeColor,
  Pyramid,
  PyramidDimension,
  PyramidColor,
  SlopeNorth,
  SlopeEast,
  SlopeSouth,
  SlopeWest,
  SlopeDimension,
  SlopeColor,
  SideX,
  SideY,
  SideXDimension,
  SideYDimension,
  SideColor,
  geometry,
} from '../src/index.js'
test('primitive dimensions reject invalid axes', () => {
  assert.throws(() => new BrickDimension(0), RangeError)
  assert.throws(() => new SlopeDimension(129), RangeError)
})
test('all polygon primitives produce finite projected faces', () => {
  const d = new SlopeDimension(12, 8),
    c = new SlopeColor(1, 2, 3)
  const shapes = [
    new Brick(new BrickDimension(8), new CubeColor(1, 2, 3)),
    new Pyramid(new PyramidDimension(8), new PyramidColor(1, 2)),
    ...[SlopeNorth, SlopeEast, SlopeSouth, SlopeWest].map((Shape) => new Shape(d, c)),
    new SideX(new SideXDimension(8), new SideColor(1)),
    new SideY(new SideYDimension(8), new SideColor(2)),
  ]
  for (const shape of shapes) {
    const faces = geometry(shape)
    assert.ok(faces.length)
    for (const face of faces) {
      assert.ok(face.points.length >= 3)
      assert.ok(face.points.flat().every(Number.isFinite))
      assert.ok(Number.isInteger(face.color))
    }
  }
})

test('Blood mark draws bounded, unique voxels', async () => {
  const { drawBloodMark } = await import('../src/index.js')
  const points = []
  const count = drawBloodMark(
    { renderObject: (_, p) => points.push([p.x, p.y, p.z].join(',')) },
    { unit: 1, radius: 7, levels: 26 },
  )
  assert.equal(count, points.length)
  assert.equal(new Set(points).size, count)
  assert.ok(count > 500 && count < 3000)
  assert.throws(() => drawBloodMark({}, { radius: 100 }), RangeError)
})

test('bricks have a rectangular footprint, thickness and three colored faces', () => {
  const dimension = new BrickDimension(24, 12, 4)
  const faces = geometry(new Brick(dimension, new CubeColor(1, 2, 3)))
  assert.deepEqual([dimension.x, dimension.y, dimension.z], [24, 12, 4])
  assert.deepEqual(
    faces.map((face) => face.color),
    [1, 2, 3],
  )
  assert.ok(faces[0].points.some((point) => point[2] === 4))
  assert.ok(faces[0].points.some((point) => point[2] === 0))
  assert.throws(() => new BrickDimension(8, 8, 0), RangeError)
})
