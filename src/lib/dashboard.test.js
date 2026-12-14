import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { byValueDesc, hoursOf } from './dashboard.js'

// Build a use case row like fetchAllUseCases() returns. Override what a test needs.
let nextId = 1
export function uc(overrides = {}) {
  return {
    id: `uc-${nextId++}`,
    title: 'Test',
    ai_tool: 'Claude',
    department_id: 'dept-sales',
    departments: { name: 'Sales' },
    hours_saved_per_week: 1,
    status: 'Idea',
    ...overrides,
  }
}

describe('helpers', () => {
  it('hoursOf reads numbers, numeric strings, and treats junk as 0', () => {
    assert.equal(hoursOf(uc({ hours_saved_per_week: 2.5 })), 2.5)
    assert.equal(hoursOf(uc({ hours_saved_per_week: '2.5' })), 2.5)
    assert.equal(hoursOf(uc({ hours_saved_per_week: null })), 0)
    assert.equal(hoursOf(uc({ hours_saved_per_week: 'abc' })), 0)
    assert.equal(hoursOf({}), 0)
  })

  it('byValueDesc sorts largest first, ties by label', () => {
    const items = [
      { label: 'B', value: 1 },
      { label: 'C', value: 3 },
      { label: 'A', value: 1 },
    ]
    assert.deepEqual(
      items.sort(byValueDesc).map((i) => i.label),
      ['C', 'A', 'B'],
    )
  })
})
