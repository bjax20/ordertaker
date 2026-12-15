import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** WCAG 2.2 AA plus axe's best practices. */
async function expectNoViolations(page: Page, state: string) {
  await page.waitForTimeout(600) // let entrance animations settle, or contrast reads mid-fade
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  const found = violations.map((v) => `${v.id}: ${v.help}\n    ${v.nodes.map((n) => n.target.join(' ')).join('\n    ')}`)
  expect(found, `axe on ${state}`).toEqual([])
}

async function fresh(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
}

/** Fills the CoCo picker with a complete drink. */
async function fillTea(page: Page, name: string) {
  await page.getByLabel(/who's it for/i).fill(name)
  await page.locator('.drinks button').first().click()
  await page.locator('.seg button:not([disabled])').first().click()
  await page.getByRole('radio').nth(2).click()
  await page.locator('.cups button:not([disabled])').first().click()
}

const headingHasFocus = (page: Page) =>
  page.evaluate(() => document.activeElement?.tagName === 'H1' ? document.activeElement.textContent : null)

test('tea order: every screen passes axe', async ({ page }) => {
  await fresh(page)
  await expectNoViolations(page, 'home')

  await page.getByRole('button', { name: /coco/i }).first().click()
  await expectNoViolations(page, 'empty order')

  await page.getByRole('button', { name: /add a drink/i }).first().click()
  await expectNoViolations(page, 'tea picker')

  await page.getByRole('button', { name: /^add/ }).last().click()
  await expectNoViolations(page, 'tea picker, missing choices flagged')

  await fillTea(page, 'Ana')
  await expectNoViolations(page, 'tea picker, filled')

  await page.getByRole('button', { name: /^add/ }).last().click()
  await expectNoViolations(page, 'order with a drink')

  await page.getByRole('button', { name: /^discard$/ }).click()
  await expectNoViolations(page, 'discard dialog')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: /show the cashier/i }).click()
  await expectNoViolations(page, 'cashier card')
})

test('coffee order and feedback page pass axe', async ({ page }) => {
  await fresh(page)
  await page.getByRole('button', { name: /starbucks/i }).first().click()
  await page.getByRole('button', { name: /add a drink/i }).first().click()
  await expectNoViolations(page, 'coffee picker')
  await page.getByLabel(/name for the cup/i).fill('Ben')
  await page.locator('.drinks button').first().click()
  await expectNoViolations(page, 'coffee picker, drink chosen')

  await page.getByRole('button', { name: /cancel/i }).click()
  await page.getByRole('button', { name: /back to shops/i }).click()
  await page.getByRole('button', { name: /send feedback/i }).click()
  await expectNoViolations(page, 'feedback page')
  await page.getByRole('button', { name: /^send$/ }).click()
  await expectNoViolations(page, 'feedback error')
})

test('focus lands on the new screen heading, so screen readers announce it', async ({ page }) => {
  await fresh(page)
  await page.getByRole('button', { name: /coco/i }).first().click()
  expect(await headingHasFocus(page)).toBe('CoCo')
  await expect(page).toHaveTitle(/your order/)

  await page.getByRole('button', { name: /add a drink/i }).first().click()
  expect(await headingHasFocus(page)).toMatch(/what are you having/i)

  await fillTea(page, 'Ana')
  await page.getByRole('button', { name: /^add/ }).last().click()
  expect(await headingHasFocus(page)).toBe('CoCo')

  await page.getByRole('button', { name: /show the cashier/i }).click()
  expect(await headingHasFocus(page)).toMatch(/show this to the cashier/i)
})

test('removing a drink by keyboard: Undo gets focus, stays, and focus comes back', async ({ page }) => {
  await fresh(page)
  await page.getByRole('button', { name: /coco/i }).first().click()
  await page.getByRole('button', { name: /add a drink/i }).first().click()
  await fillTea(page, 'Ana')
  await page.getByRole('button', { name: /^add/ }).last().click()

  await page.getByRole('button', { name: /remove ana's/i }).focus()
  await page.keyboard.press('Enter')
  const undo = page.getByRole('button', { name: 'Undo' })
  await expect(undo).toBeFocused()

  // A keyboard user on Undo keeps the toast up past its usual time.
  await page.waitForTimeout(9000)
  await expect(undo).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /edit ana's drink/i })).toBeFocused()
})

test('the add button is never announced as disabled', async ({ page }) => {
  await fresh(page)
  await page.getByRole('button', { name: /coco/i }).first().click()
  await page.getByRole('button', { name: /add a drink/i }).first().click()
  await expect(page.getByRole('button', { name: /^add/ }).last()).not.toHaveAttribute('aria-disabled')
})

test('no name needed: a blank name is "your drink", and used names become one-tap buttons', async ({ page }) => {
  await fresh(page)
  await page.getByRole('button', { name: /coco/i }).first().click()
  await page.getByRole('button', { name: /add a drink/i }).first().click()
  await fillTea(page, '')
  await page.getByRole('button', { name: /^add/ }).last().click()
  await expect(page.getByRole('status')).toHaveText(/added your drink/i)
  await expect(page.getByRole('button', { name: /edit your drink/i })).toBeVisible()

  // A named drink, then the next drink offers that name without typing.
  await page.getByRole('button', { name: /add a drink/i }).first().click()
  await fillTea(page, 'Ana')
  await page.getByRole('button', { name: /^add/ }).last().click()
  await page.getByRole('button', { name: /add a drink/i }).first().click()
  const ana = page.getByRole('group', { name: /names used before/i }).getByRole('button', { name: 'Ana' })
  await ana.click()
  await expect(ana).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel(/who's it for/i)).toHaveValue('Ana')
  await expectNoViolations(page, 'tea picker with name buttons')
})
