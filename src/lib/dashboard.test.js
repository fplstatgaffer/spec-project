import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { byValueDesc, countByStatus, hoursOf, totalHoursInUse } from './dashboard.js'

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

describe('totalHoursInUse', () => {
  it('sums hours of In use rows only', () => {
    const rows = [
      uc({ status: 'In use', hours_saved_per_week: 3 }),
      uc({ status: 'In use', hours_saved_per_week: 4.5, department_id: 'dept-hr' }),
      uc({ status: 'Idea', hours_saved_per_week: 10 }),
      uc({ status: 'Testing', hours_saved_per_week: 7 }),
      uc({ status: 'Rejected', hours_saved_per_week: 20 }),
    ]
    assert.deepEqual(totalHoursInUse(rows), { hours: 7.5, useCases: 2 })
  })

  it('handles decimals, 0 hours and numeric strings', () => {
    const rows = [
      uc({ status: 'In use', hours_saved_per_week: '2.5' }),
      uc({ status: 'In use', hours_saved_per_week: 0 }),
      uc({ status: 'In use', hours_saved_per_week: 0.25 }),
    ]
    assert.deepEqual(totalHoursInUse(rows), { hours: 2.75, useCases: 3 })
  })

  it('counts a 0-hour In use row as a use case but adds no hours', () => {
    assert.deepEqual(totalHoursInUse([uc({ status: 'In use', hours_saved_per_week: 0 })]), { hours: 0, useCases: 1 })
  })

  it('returns zeros for empty input or no In use rows', () => {
    assert.deepEqual(totalHoursInUse([]), { hours: 0, useCases: 0 })
    assert.deepEqual(totalHoursInUse(undefined), { hours: 0, useCases: 0 })
    assert.deepEqual(totalHoursInUse([uc({ status: 'Idea', hours_saved_per_week: 5 })]), { hours: 0, useCases: 0 })
  })

  it('is case-sensitive on status, matching the database values', () => {
    assert.deepEqual(totalHoursInUse([uc({ status: 'in use', hours_saved_per_week: 5 })]), { hours: 0, useCases: 0 })
  })
})

describe('countByStatus', () => {
  const asMap = (items) => Object.fromEntries(items.map((i) => [i.key, i.value]))

  it('counts use cases per status', () => {
    const rows = [
      uc({ status: 'Idea' }),
      uc({ status: 'Idea' }),
      uc({ status: 'Idea' }),
      uc({ status: 'Testing' }),
      uc({ status: 'In use' }),
      uc({ status: 'In use' }),
      uc({ status: 'Rejected' }),
    ]
    assert.deepEqual(asMap(countByStatus(rows)), { Idea: 3, Testing: 1, 'In use': 2, Rejected: 1 })
  })

  it('counts rows, not hours: 0, decimal and string hours each count once', () => {
    const rows = [
      uc({ status: 'In use', hours_saved_per_week: 0 }),
      uc({ status: 'In use', hours_saved_per_week: 2.5 }),
      uc({ status: 'In use', hours_saved_per_week: '7' }),
    ]
    assert.equal(asMap(countByStatus(rows))['In use'], 3)
  })

  it('always lists every status in workflow order, with 0 where there are none', () => {
    const result = countByStatus([uc({ status: 'Rejected' })])
    assert.deepEqual(
      result.map((i) => i.key),
      ['Idea', 'Testing', 'In use', 'Rejected'],
    )
    assert.deepEqual(asMap(result), { Idea: 0, Testing: 0, 'In use': 0, Rejected: 1 })
  })

  it('returns zeros for every status on empty input', () => {
    for (const input of [[], undefined]) {
      assert.deepEqual(asMap(countByStatus(input)), { Idea: 0, Testing: 0, 'In use': 0, Rejected: 0 })
    }
  })

  it('ignores unknown statuses, so the counts still add up to the known rows', () => {
    const rows = [uc({ status: 'Idea' }), uc({ status: 'in use' }), uc({ status: 'toString' })]
    const result = countByStatus(rows)
    assert.deepEqual(asMap(result), { Idea: 1, Testing: 0, 'In use': 0, Rejected: 0 })
    assert.equal(
      result.reduce((sum, i) => sum + i.value, 0),
      1,
    )
  })
})