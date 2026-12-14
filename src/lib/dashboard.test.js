import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  byValueDesc,
  countByStatus,
  hoursByDepartment,
  hoursOf,
  totalHoursInUse,
  countByTool,
} from './dashboard.js'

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

describe('hoursByDepartment', () => {
  const departments = [
    { id: 'dept-finance', name: 'Finance' },
    { id: 'dept-hr', name: 'HR' },
    { id: 'dept-it', name: 'IT' },
    { id: 'dept-marketing', name: 'Marketing' },
    { id: 'dept-sales', name: 'Sales' },
  ]
  const asMap = (items) => Object.fromEntries(items.map((i) => [i.label, i.value]))

  it('sums In use hours per department', () => {
    const rows = [
      uc({ status: 'In use', department_id: 'dept-sales', hours_saved_per_week: 3 }),
      uc({ status: 'In use', department_id: 'dept-sales', hours_saved_per_week: 2 }),
      uc({ status: 'In use', department_id: 'dept-it', hours_saved_per_week: 4 }),
      uc({ status: 'In use', department_id: 'dept-hr', hours_saved_per_week: 1 }),
    ]
    assert.deepEqual(asMap(hoursByDepartment(rows, departments)), {
      Sales: 5,
      IT: 4,
      HR: 1,
      Finance: 0,
      Marketing: 0,
    })
  })

  it('counts only In use rows', () => {
    const rows = [
      uc({ status: 'In use', department_id: 'dept-hr', hours_saved_per_week: 2 }),
      uc({ status: 'Idea', department_id: 'dept-hr', hours_saved_per_week: 10 }),
      uc({ status: 'Testing', department_id: 'dept-it', hours_saved_per_week: 10 }),
      uc({ status: 'Rejected', department_id: 'dept-sales', hours_saved_per_week: 10 }),
    ]
    const map = asMap(hoursByDepartment(rows, departments))
    assert.equal(map.HR, 2)
    assert.equal(map.IT, 0)
    assert.equal(map.Sales, 0)
  })

  it('handles decimals, 0 hours and numeric strings', () => {
    const rows = [
      uc({ status: 'In use', department_id: 'dept-finance', hours_saved_per_week: '2.5' }),
      uc({ status: 'In use', department_id: 'dept-finance', hours_saved_per_week: 0.25 }),
      uc({ status: 'In use', department_id: 'dept-finance', hours_saved_per_week: 0 }),
    ]
    assert.equal(asMap(hoursByDepartment(rows, departments)).Finance, 2.75)
  })

  it('adds up to totalHoursInUse', () => {
    const rows = [
      uc({ status: 'In use', department_id: 'dept-sales', hours_saved_per_week: 3.5 }),
      uc({ status: 'In use', department_id: 'dept-it', hours_saved_per_week: '1.5' }),
      uc({ status: 'In use', department_id: 'dept-gone', hours_saved_per_week: 2 }),
      uc({ status: 'Idea', department_id: 'dept-hr', hours_saved_per_week: 9 }),
    ]
    const sum = hoursByDepartment(rows, departments).reduce((s, i) => s + i.value, 0)
    assert.equal(sum, totalHoursInUse(rows).hours)
  })

  it('puts hours on an unlisted department in an Unknown row, last', () => {
    const rows = [
      uc({ status: 'In use', department_id: 'dept-gone', hours_saved_per_week: 9 }),
      uc({ status: 'In use', department_id: 'dept-hr', hours_saved_per_week: 1 }),
    ]
    const items = hoursByDepartment(rows, departments)
    assert.equal(items.at(-1).label, 'Unknown department')
    assert.equal(items.at(-1).value, 9)
    assert.equal(items.length, 6)
  })

  it('has no Unknown row when every department is known', () => {
    const items = hoursByDepartment([uc({ status: 'In use', department_id: 'dept-hr' })], departments)
    assert.equal(items.length, 5)
    assert.ok(items.every((i) => i.label !== 'Unknown department'))
  })

  it('sorts largest first, ties by name A to Z', () => {
    const rows = [
      uc({ status: 'In use', department_id: 'dept-sales', hours_saved_per_week: 2 }),
      uc({ status: 'In use', department_id: 'dept-hr', hours_saved_per_week: 2 }),
      uc({ status: 'In use', department_id: 'dept-it', hours_saved_per_week: 5 }),
    ]
    assert.deepEqual(
      hoursByDepartment(rows, departments).map((i) => i.label),
      ['IT', 'HR', 'Sales', 'Finance', 'Marketing'],
    )
  })

  it('returns every department at 0 on empty input', () => {
    for (const input of [[], undefined]) {
      assert.deepEqual(hoursByDepartment(input, departments), [
        { key: 'dept-finance', label: 'Finance', value: 0 },
        { key: 'dept-hr', label: 'HR', value: 0 },
        { key: 'dept-it', label: 'IT', value: 0 },
        { key: 'dept-marketing', label: 'Marketing', value: 0 },
        { key: 'dept-sales', label: 'Sales', value: 0 },
      ])
    }
  })
})

describe('countByTool', () => {
  const asMap = (items) => Object.fromEntries(items.map((i) => [i.label, i.value]))

  it('counts use cases per tool', () => {
    const rows = [
      uc({ ai_tool: 'ChatGPT' }),
      uc({ ai_tool: 'ChatGPT' }),
      uc({ ai_tool: 'ChatGPT' }),
      uc({ ai_tool: 'Claude' }),
      uc({ ai_tool: 'Claude' }),
      uc({ ai_tool: 'Other' }),
    ]
    assert.deepEqual(asMap(countByTool(rows)), { ChatGPT: 3, Claude: 2, Other: 1, Copilot: 0, Gemini: 0 })
  })

  it('counts every status, including Rejected', () => {
    const rows = ['Idea', 'Testing', 'In use', 'Rejected'].map((status) => uc({ ai_tool: 'Gemini', status }))
    assert.equal(asMap(countByTool(rows)).Gemini, 4)
  })

  it('counts rows, not hours: 0, decimal and string hours each count once', () => {
    const rows = [
      uc({ ai_tool: 'Copilot', hours_saved_per_week: 0 }),
      uc({ ai_tool: 'Copilot', hours_saved_per_week: 2.5 }),
      uc({ ai_tool: 'Copilot', hours_saved_per_week: '10' }),
    ]
    assert.equal(asMap(countByTool(rows)).Copilot, 3)
  })

  it('sorts most used first, ties by name A to Z', () => {
    const rows = [
      uc({ ai_tool: 'Gemini' }),
      uc({ ai_tool: 'Copilot' }),
      uc({ ai_tool: 'Other' }),
      uc({ ai_tool: 'Other' }),
    ]
    assert.deepEqual(
      countByTool(rows).map((i) => i.label),
      ['Other', 'Copilot', 'Gemini', 'ChatGPT', 'Claude'],
    )
  })

  it('returns every tool at 0 on empty input, A to Z', () => {
    for (const input of [[], undefined]) {
      assert.deepEqual(countByTool(input), [
        { key: 'ChatGPT', label: 'ChatGPT', value: 0 },
        { key: 'Claude', label: 'Claude', value: 0 },
        { key: 'Copilot', label: 'Copilot', value: 0 },
        { key: 'Gemini', label: 'Gemini', value: 0 },
        { key: 'Other', label: 'Other', value: 0 },
      ])
    }
  })

  it('ignores unknown tools, so counts add up to the known rows', () => {
    const rows = [uc({ ai_tool: 'Claude' }), uc({ ai_tool: 'Bard' }), uc({ ai_tool: 'claude' })]
    const items = countByTool(rows)
    assert.equal(items.length, 5)
    assert.equal(
      items.reduce((s, i) => s + i.value, 0),
      1,
    )
  })
})