import { test, expect } from '@playwright/test'

// ── Navigation ────────────────────────────────────────────────────────────────

test.describe('Navigation', () => {
  test('fixed nav renders brand emblem, wordmark, and primary links including unified Work link', async ({ page, isMobile }) => {
    await page.goto('/')
    const brandLink = page.locator('header a[href="#top"]')
    await expect(brandLink).toContainText('Legacya Sphere')
    await expect(brandLink.locator('img[alt="Legacya Sphere emblem"]')).toBeVisible()

    test.skip(isMobile, 'desktop links hidden on mobile behind burger menu')
    const nav = page.locator('header nav[aria-label="Primary"]')
    await expect(nav.locator('a[href="/#about"]')).toBeVisible()
    await expect(nav.locator('a[href="/#services"]')).toBeVisible()
    await expect(nav.locator('a[href="/work"]')).toHaveText('Work')
    await expect(nav.locator('a[href="/#process"]')).toBeVisible()
    await expect(nav.locator('a[href="/#ai-workflow"]')).toBeVisible()
    await expect(page.locator('header button.btn-primary')).toContainText('Start a Project')
  })

  test('burger menu opens and closes on mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'burger only rendered on mobile')
    await page.goto('/')
    const burger = page.locator('button[aria-label="Toggle menu"]')
    await expect(burger).toBeVisible()
    await burger.click()
    await expect(page.locator('nav[aria-label="Mobile"]')).toHaveClass(/open/)
    await burger.click()
    await expect(page.locator('nav[aria-label="Mobile"]')).not.toHaveClass(/open/)
  })

  test('Ctrl-click and middle-click on the Work nav link do not hijack navigation', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'desktop primary nav link check')
    await page.goto('/')
    const workLink = page.locator('header nav[aria-label="Primary"] a[href="/work"]')

    // Dispatch synthetic Ctrl+click and middle-click events and verify default is NOT prevented
    // and history URL stays on `/`
    const hijacked = await workLink.evaluate((el) => {
      let prevented = false
      const onPreventProbe = (e: MouseEvent) => {
        if (e.defaultPrevented) prevented = true
        e.preventDefault() // stop headless browser from opening an actual popup
      }
      window.addEventListener('click', onPreventProbe)

      el.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }),
      )
      el.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 }),
      )

      window.removeEventListener('click', onPreventProbe)
      return prevented
    })

    expect(hijacked).toBe(false)
    await expect(page).toHaveURL(/\/$/)
  })
})

// ── Hero ──────────────────────────────────────────────────────────────────────

test.describe('Hero', () => {
  test('headline renders AI-native studio positioning', async ({ page }) => {
    await page.goto('/')
    const h1 = page.locator('h1')
    await expect(h1).toContainText('Business systems.')
    await expect(h1).toContainText('Brand visuals.')
    await expect(h1).toContainText('One AI-native studio.')
  })

  test('hero CTAs and service chooser chips trigger project inquiry and explore work', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.locator('#hero button.btn-primary', { hasText: 'Start a Project' }),
    ).toBeVisible()
    await expect(
      page.locator('#hero a.btn-secondary[href="#work"]', { hasText: 'See My Work' }),
    ).toBeVisible()
    for (const chip of ['Website', 'Internal tool', 'Automation', 'Visuals']) {
      await expect(page.locator('#hero button', { hasText: chip })).toBeVisible()
    }
  })
})

// ── Services / What I Do ─────────────────────────────────────────────────────

test.describe('What I Do', () => {
  test('renders the four core service categories in exact order (01 Digital, 02 Ads, 03 Motion, 04 Cinematic) and routes to the right /work target', async ({
    page,
  }) => {
    await page.goto('/')
    const services = page.locator('#services')
    const headings = services.locator('article h3')
    await expect(headings).toHaveText([
      'Digital Experiences & Business Systems',
      'Advertising & Campaign Assets',
      'Motion Animation',
      'Cinematic Video & Visual Production',
    ])

    const indices = services.locator('article').locator('span', { hasText: /^0[1-4]\.$/ })
    await expect(indices).toHaveText(['01.', '02.', '03.', '04.'])

    // Card 02 (Ads) goes to /work?creative=Advertising... and selects the Advertising tab
    await services.locator('article').nth(1).getByRole('button', { name: 'See My Work' }).click()
    await expect(page).toHaveURL(/\/work\?creative=Advertising/)
    await expect(
      page
        .locator('#creative-work')
        .getByRole('button', { name: 'Advertising & Campaign Assets' }),
    ).toHaveClass(/bg-blue-deep/)

    // Card 03 (Motion) goes to /work#motion-work (third row of the showcase card)
    await page.goto('/')
    await services.locator('article').nth(2).getByRole('button', { name: 'See My Work' }).click()
    await expect(page).toHaveURL(/\/work#motion-work$/)
    await expect(page.locator('#motion-work')).toBeVisible()

    // Card 04 (Cinematic) goes to /work?creative=Cinematic... and selects the Cinematic tab
    await page.goto('/')
    await services.locator('article').nth(3).getByRole('button', { name: 'See My Work' }).click()
    await expect(page).toHaveURL(/\/work\?creative=Cinematic/)
    await expect(
      page
        .locator('#creative-work')
        .getByRole('button', { name: 'Cinematic Video & Visual Production' }),
    ).toHaveClass(/bg-blue-deep/)
  })
})

// ── Home Preview & Dedicated /work Page Routing ──────────────────────────────

test.describe('Work Preview & /work Routing', () => {
  test('clicking "See all work" on the home page navigates to /work, focuses h1, and shows #work-panel and #creative-work (which are absent on /)', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.locator('#work-panel')).toHaveCount(0)
    await expect(page.locator('#creative-work')).toHaveCount(0)
    await expect(page.locator('#motion-work')).toBeVisible()

    const seeAllBtn = page.locator('#work a.btn-primary', { hasText: 'See all work' })
    await expect(seeAllBtn).toBeVisible()
    await seeAllBtn.click()

    await expect(page).toHaveURL(/\/work$/)
    const h1 = page.locator('main h1')
    await expect(h1).toBeVisible()
    await expect(h1).toHaveText('Selected work')
    await expect(h1).toBeFocused()
    await expect(page.locator('#work-panel')).toBeVisible()
    await expect(page.locator('#creative-work article')).toHaveCount(3)
    await expect(page.locator('#motion-work')).toBeVisible()
    await expect(
      page.locator('header nav[aria-label="Primary"] a[href="/work"]'),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('direct page.goto("/work"), reload on /work, and browser back return to home page at the right place', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const workSection = page.locator('#work')
    await workSection.scrollIntoViewIfNeeded()
    const homeScrollBefore = await page.evaluate(() => window.scrollY)
    expect(homeScrollBefore).toBeGreaterThan(200)

    await workSection.locator('a.btn-primary', { hasText: 'See all work' }).click()
    await expect(page).toHaveURL(/\/work$/)
    await expect(page.locator('main h1')).toHaveText('Selected work')

    // Reload on /work works
    await page.reload()
    await expect(page).toHaveURL(/\/work$/)
    await expect(page.locator('main h1')).toHaveText('Selected work')
    await expect(page.locator('#work-panel')).toBeVisible()

    // Direct goto('/work') works
    await page.goto('/work')
    await expect(page.locator('main h1')).toHaveText('Selected work')

    // Navigate from home scrolled position and press Back
    await page.goto('/')
    const seeAllBtn = page.locator('#work a.btn-primary', { hasText: 'See all work' })
    await seeAllBtn.scrollIntoViewIfNeeded()
    const scrollBeforeNav = await page.evaluate(() => window.scrollY)
    expect(scrollBeforeNav).toBeGreaterThan(200)
    await seeAllBtn.click()
    await expect(page).toHaveURL(/\/work$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await expect
      .poll(async () => {
        const y = await page.evaluate(() => window.scrollY)
        return Math.abs(y - scrollBeforeNav)
      })
      .toBeLessThan(150)
  })

  test('/work renders "Back to main page" in EN and ID in both the header and closing section', async ({
    page,
  }) => {
    await page.goto('/work')

    const backLinksEn = page.locator('main a', { hasText: 'Back to main page' })
    await expect(backLinksEn).toHaveCount(2)
    await expect(backLinksEn.nth(0)).toBeVisible()
    await expect(backLinksEn.nth(1)).toBeVisible()

    await page
      .locator('header button[aria-label="Switch language to Indonesian"]')
      .first()
      .click()
    const backLinksId = page.locator('main a', { hasText: 'Kembali ke beranda' })
    await expect(backLinksId).toHaveCount(2)
    await expect(backLinksId.nth(0)).toBeVisible()
    await expect(backLinksId.nth(1)).toBeVisible()
  })

  test('/work "Back to main page" buttons meet the 44px minimum tap target on mobile (375px)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/work')

    const backLinks = page.locator('main a', { hasText: 'Back to main page' })
    await expect(backLinks).toHaveCount(2)

    const topBox = await backLinks.nth(0).boundingBox()
    expect(topBox).not.toBeNull()
    expect(topBox!.height).toBeGreaterThanOrEqual(44)

    await backLinks.nth(1).scrollIntoViewIfNeeded()
    const bottomBox = await backLinks.nth(1).boundingBox()
    expect(bottomBox).not.toBeNull()
    expect(bottomBox!.height).toBeGreaterThanOrEqual(44)
  })

  test('clicking "Back to main page" on /work navigates client-side to "/#process" without page reload and shows the Process heading below the fixed nav', async ({
    page,
  }) => {
    await page.goto('/work')
    await page.evaluate(() => {
      ;(window as unknown as { __spaMarker?: boolean }).__spaMarker = true
    })

    const backLinks = page.locator('main a', { hasText: 'Back to main page' })
    await backLinks.first().click()

    await expect(page).toHaveURL(/\/#process$/)
    expect(
      await page.evaluate(
        () => (window as unknown as { __spaMarker?: boolean }).__spaMarker === true,
      ),
    ).toBe(true)

    const processHeading = page.locator('#process h2', {
      hasText: 'Five clear steps from brief to launch',
    })
    await expect(processHeading).toBeVisible()

    // Ensure the Process heading sits below the fixed top navigation bar
    await expect
      .poll(async () => {
        return await page.evaluate(() => {
          const navBottom =
            document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
          const headingTop =
            document.querySelector('#process h2')?.getBoundingClientRect().top ?? 0
          return headingTop - navBottom
        })
      })
      .toBeGreaterThanOrEqual(0)
  })

  test('browser Back after clicking "Back to main page" returns to /work and restores its scroll position', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/work')

    await page.evaluate(() => {
      window.scrollTo({ top: 60, left: 0, behavior: 'instant' as ScrollBehavior })
    })
    const workScrollBefore = await page.evaluate(() => window.scrollY)
    expect(workScrollBefore).toBe(60)

    await page.locator('main a', { hasText: 'Back to main page' }).first().click()
    await expect(page).toHaveURL(/\/#process$/)

    await page.goBack()
    await expect(page).toHaveURL(/\/work$/)
    await expect
      .poll(async () => {
        const y = await page.evaluate(() => window.scrollY)
        return Math.abs(y - workScrollBefore)
      })
      .toBeLessThan(20)
  })

  test('clicking the active photo in the home showcase (systems, raw visuals, films) opens /work with that exact item and post-ready opens its overview dialog', async ({
    page,
  }) => {
    await page.goto('/')
    const digitalRow = page.getByTestId('curve-row-digital')

    // Home Systems row starts on BrightPath, steps to Allure (2 / 3), and omits InventoryOS
    await expect(digitalRow.locator('.cs-title')).toHaveText(
      'BrightPath Clinic Website & Patient Portal',
    )
    await expect(digitalRow.locator('.cs-cnt')).toHaveText('1 / 3')
    await digitalRow.locator('button.cs-btn.cs-nx').click()
    await expect(digitalRow.locator('.cs-title')).toHaveText('Allure')
    await expect(digitalRow.locator('.cs-cnt')).toHaveText('2 / 3')
    await digitalRow.locator('button.cs-c.cs-mid').click()

    await expect(page).toHaveURL(/\/work\?project=ai-cv-screening$/)
    await expect(page.locator('#work-panel h3', { hasText: 'Allure' })).toBeVisible()

    // Return home, step Raw visuals row to LATE Black Cold Brew (2 / 2), and click center photo
    await page.goto('/')
    const rawRow = page.getByTestId('curve-row-raw-visuals')
    await expect(rawRow.locator('.cs-title')).toHaveText('Hanasui Cosmetics')
    await expect(rawRow.locator('.cs-cnt')).toHaveText('1 / 2')
    await rawRow.locator('button.cs-btn.cs-nx').click()
    await expect(rawRow.locator('.cs-title')).toHaveText('LATE Black Cold Brew')
    await expect(rawRow.locator('.cs-cnt')).toHaveText('2 / 2')
    await rawRow.locator('button.cs-c.cs-mid').click()

    await expect(page).toHaveURL(/\/work\?creative=late-cold-brew-campaign$/)
    const dialog = page.locator('#creative-work [role="dialog"]')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('LATE Black Cold Brew')

    // Return home, cycle Post-ready row across Halyard -> Lanai -> Marea -> Vela, and open overview dialog
    await page.goto('/')
    const postReadyRow = page.getByTestId('curve-row-post-ready')
    await expect(postReadyRow.locator('.cs-title')).toHaveText('Halyard Coastal')
    await expect(postReadyRow.locator('.cs-cnt')).toHaveText('1 / 4')
    await postReadyRow.locator('button.cs-btn.cs-nx').click()
    await expect(postReadyRow.locator('.cs-title')).toHaveText('Lanai Motion')
    await expect(postReadyRow.locator('.cs-cnt')).toHaveText('2 / 4')
    await postReadyRow.locator('button.cs-btn.cs-nx').click()
    await expect(postReadyRow.locator('.cs-title')).toHaveText('Marea Watch')
    await expect(postReadyRow.locator('.cs-cnt')).toHaveText('3 / 4')
    await postReadyRow.locator('button.cs-btn.cs-nx').click()
    await expect(postReadyRow.locator('.cs-title')).toHaveText('Vela')
    await expect(postReadyRow.locator('.cs-cnt')).toHaveText('4 / 4')
    await postReadyRow.locator('button.cs-c.cs-mid').click()

    const postReadyDialog = page.locator('#work [role="dialog"]')
    await expect(postReadyDialog).toBeVisible()
    await expect(postReadyDialog).toContainText('Vela')
    await page.keyboard.press('Escape')
    await expect(postReadyDialog).toHaveCount(0)

    // Cinematic Films row opens /work?creative=<id> with 0 <video> mounted on home
    const filmsRow = page.getByTestId('curve-row-films')
    await expect(filmsRow.locator('.cs-cnt')).toHaveText('1 / 3')
    await expect(page.locator('video')).toHaveCount(0)
    await filmsRow.locator('button.cs-c.cs-mid').click()
    await expect(page).toHaveURL(/\/work\?creative=hanasui-cosmetic-commercial-video$/)
    await expect(page.locator('#creative-work [role="dialog"]')).toBeVisible()
  })

  test('from /work, nav links to About, Services, and Contact land on the right home section', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'desktop primary nav link check')
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto('/work')
    await page.locator('header nav[aria-label="Primary"] a[href="/#about"]').click()
    await expect(page).toHaveURL(/\/#about$/)
    await expect
      .poll(async () => {
        const box = await page.locator('#about').boundingBox()
        return box ? Math.abs(box.y) : 9999
      })
      .toBeLessThan(200)

    await page.goto('/work')
    await page.locator('header nav[aria-label="Primary"] a[href="/#services"]').click()
    await expect(page).toHaveURL(/\/#services$/)
    await expect
      .poll(async () => {
        const box = await page.locator('#services').boundingBox()
        return box ? Math.abs(box.y) : 9999
      })
      .toBeLessThan(200)

    await page.goto('/work')
    await page.locator('main a.btn-primary', { hasText: 'Start a Project' }).click()
    await expect(page).toHaveURL(/\/#contact$/)
    await expect
      .poll(async () => {
        const box = await page.locator('#contact').boundingBox()
        return box ? Math.abs(box.y) : 9999
      })
      .toBeLessThan(200)
  })

  test('triggerProjectScope from /work ("Request Similar Work") lands on the home contact form with the right service and reference preselected', async ({
    page,
  }) => {
    await page.goto('/work')

    // Open a Creative campaign card modal and click "Request Similar Work"
    await page.locator('#creative-work article').first().click()
    const dialog = page.locator('#creative-work [role="dialog"]')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Request Similar Work' }).click()

    await expect(page).toHaveURL(/\/#contact$/)
    const cta = page.locator('#contact')
    await expect(cta).toContainText('Advertising & Campaign Assets')
    await expect(cta).toContainText('Hanasui Cosmetics: Tactile Product & Shade Campaign')
  })
})

// ── Work / case studies on /work ─────────────────────────────────────────────

test.describe('Digital Work & Curve Showcase on /work', () => {
  test('renders the light curve showcase card and cycles all 5 projects into #work-panel', async ({
    page,
  }) => {
    await page.goto('/work')
    const work = page.locator('#work')
    const digitalRow = work.getByTestId('curve-row-digital')
    const nextBtn = digitalRow.locator('button.cs-btn.cs-nx')
    const prevBtn = digitalRow.locator('button.cs-btn.cs-pl')
    const panel = work.locator('#work-panel')

    await expect(digitalRow.locator('.cs-title')).toHaveText('SerbaPremi Storefront')
    await expect(digitalRow.locator('.cs-cnt')).toHaveText('1 / 5')
    await expect(panel.locator('h3', { hasText: 'SerbaPremi Storefront' })).toBeVisible()

    const expectedSequence: [string, string][] = [
      ['InventoryOS', '2 / 5'],
      ['Allure', '3 / 5'],
      ['BrightPath Clinic Website & Patient Portal', '4 / 5'],
      ['Legacya Restaurant & Kitchen System', '5 / 5'],
    ]

    for (const [name, counter] of expectedSequence) {
      await nextBtn.click()
      await expect(digitalRow.locator('.cs-title')).toHaveText(name)
      await expect(digitalRow.locator('.cs-cnt')).toHaveText(counter)
      await expect(panel.locator('h3', { hasText: name })).toBeVisible()
    }

    // Wrap back to first and test Previous button
    await nextBtn.click()
    await expect(digitalRow.locator('.cs-title')).toHaveText('SerbaPremi Storefront')
    await expect(digitalRow.locator('.cs-cnt')).toHaveText('1 / 5')

    await nextBtn.click()
    await expect(digitalRow.locator('.cs-title')).toHaveText('InventoryOS')
    await prevBtn.click()
    await expect(digitalRow.locator('.cs-title')).toHaveText('SerbaPremi Storefront')
  })

  test('supports clicking side neighbor photos and keyboard ArrowLeft/ArrowRight on both rows', async ({
    page,
  }) => {
    await page.goto('/work')
    const digitalRow = page.getByTestId('curve-row-digital')
    const creativeRow = page.getByTestId('curve-row-creative')

    // Click right neighbor photo on row 1 (top-left of side card, outside the centered round button)
    await digitalRow.locator('button.cs-c.cs-side.cs-nx').click({ position: { x: 75, y: 20 } })
    await expect(digitalRow.locator('.cs-title')).toHaveText('InventoryOS')
    await expect(digitalRow.locator('.cs-cnt')).toHaveText('2 / 5')

    // Keyboard ArrowRight / ArrowLeft on row 1
    await digitalRow.focus()
    await page.keyboard.press('ArrowRight')
    await expect(digitalRow.locator('.cs-title')).toHaveText('Allure')
    await page.keyboard.press('ArrowLeft')
    await expect(digitalRow.locator('.cs-title')).toHaveText('InventoryOS')

    // Row 2 navigation: button, neighbor photo, keyboard, and center photo modal open
    await expect(creativeRow.locator('.cs-title')).toHaveText('Hanasui Cosmetics')
    await expect(creativeRow.locator('.cs-cnt')).toHaveText('1 / 6')

    await creativeRow.locator('button.cs-btn.cs-nx').click()
    await expect(creativeRow.locator('.cs-title')).toHaveText('Flame-Grilled Burger')
    await expect(creativeRow.locator('.cs-cnt')).toHaveText('2 / 6')

    await creativeRow.locator('button.cs-btn.cs-pl').click()
    await expect(creativeRow.locator('.cs-title')).toHaveText('Hanasui Cosmetics')
    await expect(creativeRow.locator('.cs-cnt')).toHaveText('1 / 6')

    await creativeRow.locator('button.cs-c.cs-side.cs-nx').click({ position: { x: 75, y: 20 } })
    await expect(creativeRow.locator('.cs-title')).toHaveText('Flame-Grilled Burger')

    await creativeRow.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(creativeRow.locator('.cs-title')).toHaveText('Hanasui Cosmetics')

    // Clicking active center photo on row 2 opens creative modal
    await creativeRow.locator('button.cs-c.cs-mid').click()
    const dialog = page.locator('#creative-work [role="dialog"]')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('Hanasui Cosmetics')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('focus and blur at 1440px: center photo is sharp (opacity 1, filter none) and side photos are blurred & dimmed', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    for (const rowTestId of [
      'curve-row-digital',
      'curve-row-raw-visuals',
      'curve-row-post-ready',
      'curve-row-films',
    ]) {
      const row = page.getByTestId(rowTestId)
      const midStyle = await row.locator('.cs-c.cs-mid').evaluate((el) => {
        const s = window.getComputedStyle(el)
        return { opacity: s.opacity, filter: s.filter }
      })
      expect(midStyle.opacity).toBe('1')
      expect(midStyle.filter).toBe('none')

      for (const sideSelector of ['.cs-c.cs-side.cs-pl', '.cs-c.cs-side.cs-nx']) {
        const sideStyle = await row.locator(sideSelector).evaluate((el) => {
          const s = window.getComputedStyle(el)
          return { opacity: parseFloat(s.opacity), filter: s.filter }
        })
        expect(sideStyle.opacity).toBeLessThan(0.7)
        expect(sideStyle.filter).toContain('blur')
      }
    }
  })

  test('zero button overlap with center photo and >=44px tap targets at 1440px, 390px, and 375px', async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(viewport)
      await page.goto('/')

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(hasOverflow).toBe(false)

      for (const rowTestId of [
        'curve-row-digital',
        'curve-row-raw-visuals',
        'curve-row-post-ready',
        'curve-row-films',
      ]) {
        const row = page.getByTestId(rowTestId)
        await row.scrollIntoViewIfNeeded()

        const midBox = await row.locator('.cs-c.cs-mid').boundingBox()
        const plBtnBox = await row.locator('.cs-btn.cs-pl').boundingBox()
        const nxBtnBox = await row.locator('.cs-btn.cs-nx').boundingBox()

        expect(midBox).not.toBeNull()
        expect(plBtnBox).not.toBeNull()
        expect(nxBtnBox).not.toBeNull()

        expect(plBtnBox!.width).toBeGreaterThanOrEqual(44)
        expect(plBtnBox!.height).toBeGreaterThanOrEqual(44)
        expect(nxBtnBox!.width).toBeGreaterThanOrEqual(44)
        expect(nxBtnBox!.height).toBeGreaterThanOrEqual(44)

        const intersects = (
          a: NonNullable<typeof midBox>,
          b: NonNullable<typeof midBox>,
        ) =>
          a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y

        expect(intersects(plBtnBox!, midBox!)).toBe(false)
        expect(intersects(nxBtnBox!, midBox!)).toBe(false)
      }
    }
  })

  test('phone layout (390px): side photos are at least 60px visible inside card, buttons sit in lower half of stage, and .cs-ln is never cut off in EN or ID', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const cardBox = await page.getByTestId('curve-showcase-card').boundingBox()
    expect(cardBox).not.toBeNull()

    for (const rowTestId of [
      'curve-row-digital',
      'curve-row-raw-visuals',
      'curve-row-post-ready',
      'curve-row-films',
    ]) {
      const row = page.getByTestId(rowTestId)
      const stageBox = await row.locator('.cs-stage').boundingBox()
      const plSideBox = await row.locator('.cs-c.cs-side.cs-pl').boundingBox()
      const nxSideBox = await row.locator('.cs-c.cs-side.cs-nx').boundingBox()
      const plBtnBox = await row.locator('.cs-btn.cs-pl').boundingBox()
      const nxBtnBox = await row.locator('.cs-btn.cs-nx').boundingBox()

      expect(stageBox).not.toBeNull()
      expect(plSideBox).not.toBeNull()
      expect(nxSideBox).not.toBeNull()
      expect(plBtnBox).not.toBeNull()
      expect(nxBtnBox).not.toBeNull()

      const visibleWidthInsideCard = (box: NonNullable<typeof plSideBox>) => {
        const left = Math.max(box.x, cardBox!.x)
        const right = Math.min(box.x + box.width, cardBox!.x + cardBox!.width)
        return Math.max(0, right - left)
      }

      expect(visibleWidthInsideCard(plSideBox!)).toBeGreaterThanOrEqual(60)
      expect(visibleWidthInsideCard(nxSideBox!)).toBeGreaterThanOrEqual(60)

      const stageMidY = stageBox!.y + stageBox!.height / 2
      expect(plBtnBox!.y + plBtnBox!.height / 2).toBeGreaterThan(stageMidY)
      expect(nxBtnBox!.y + nxBtnBox!.height / 2).toBeGreaterThan(stageMidY)
    }

    const assertNoCutOffLines = async () => {
      const lines = page.locator('#work .cs-ln')
      const count = await lines.count()
      expect(count).toBe(4)
      for (let i = 0; i < count; i++) {
        const metrics = await lines.nth(i).evaluate((el) => {
          const s = window.getComputedStyle(el)
          return {
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
            scrollHeight: el.scrollHeight,
            clientHeight: el.clientHeight,
            textOverflow: s.textOverflow,
            whiteSpace: s.whiteSpace,
          }
        })
        expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1)
        expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1)
        expect(
          metrics.textOverflow === 'ellipsis' && metrics.whiteSpace === 'nowrap',
        ).toBe(false)
      }
    }

    await assertNoCutOffLines()
    await page
      .locator('header button[aria-label="Switch language to Indonesian"]')
      .first()
      .click()
    await assertNoCutOffLines()
  })

  test('labels every project and concept piece honestly in EN and ID and loads zero <video> on initial load of both / and /work', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.locator('video')).toHaveCount(0)

    await page.goto('/work')
    await expect(page.locator('video')).toHaveCount(0)

    const work = page.locator('#work')
    const digitalBadge = work.getByTestId('curve-row-digital').locator('.cs-badge')
    const creativeBadge = work.getByTestId('curve-row-creative').locator('.cs-badge')

    await expect(digitalBadge).toHaveText('Live shipped product')
    await expect(creativeBadge).toHaveText(
      'Concept work · not commissioned by the brand',
    )
    await expect(work.getByText('Verified Live Product')).toHaveCount(0)

    await page
      .locator('header button[aria-label="Switch language to Indonesian"]')
      .first()
      .click()

    await expect(digitalBadge).toHaveText('Produk aktif yang sudah tayang')
    await expect(creativeBadge).toHaveText('Karya konsep · bukan pesanan resmi brand')
  })

  test('never renders TODO(yoga) placeholders', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('TODO(yoga)')).toHaveCount(0)
    await page.goto('/work')
    await expect(page.getByText('TODO(yoga)')).toHaveCount(0)
  })

  test('every project in the showcase links to a live deployment in #work-panel on /work', async ({
    page,
  }) => {
    await page.goto('/work')
    const work = page.locator('#work')
    const nextBtn = work.getByTestId('curve-row-digital').locator('button.cs-btn.cs-nx')

    for (let i = 0; i < 4; i++) {
      const link = work.locator('#work-panel a.link-sweep')
      await expect(link).toHaveCount(1)
      await expect(link).toHaveAttribute('href', /^https:\/\//)
      await nextBtn.click()
    }
  })

  test('clicking Work nav link navigates to /work', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'desktop primary nav link check')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const nav = page.locator('header nav[aria-label="Primary"]')

    await nav.locator('a[href="/work"]').click()
    await expect(page).toHaveURL(/\/work$/)
    await expect(page.locator('#work-panel')).toBeVisible()
    await expect(page.locator('#creative-work')).toBeVisible()
  })
})

// ── Creative Work on /work ───────────────────────────────────────────────────

test.describe('Creative Work', () => {
  test('renders category filter tabs on /work, loads zero <video> on initial load, and mounts video only after clicking Cinematic tab', async ({
    page,
  }) => {
    await page.goto('/work')
    const creative = page.locator('#creative-work')
    const cards = creative.locator('article')
    await expect(cards).toHaveCount(3)
    await expect(page.locator('video')).toHaveCount(0)
    await expect(
      creative.getByText('Concept work · not commissioned by the brand'),
    ).toHaveCount(3)

    await creative
      .getByRole('button', { name: 'Cinematic Video & Visual Production' })
      .click()
    await expect(cards).toHaveCount(3)
    await cards.first().scrollIntoViewIfNeeded()
    await expect(creative.locator('video').first()).toBeAttached()
    expect(await creative.locator('video').count()).toBeGreaterThan(0)
    await expect(
      creative.getByText('Concept work · not commissioned by the brand'),
    ).toHaveCount(3)
  })

  test('deep links ?creative=<id> open the right modal and select the matching tab in #creative-work', async ({
    page,
  }) => {
    await page.goto('/work?creative=artisan-burger-campaign')
    const creative = page.locator('#creative-work')
    await expect(
      creative.getByRole('button', { name: 'Advertising & Campaign Assets' }),
    ).toHaveClass(/bg-blue-deep/)
    const adDialog = creative.locator('[role="dialog"]')
    await expect(adDialog).toBeVisible()
    await expect(adDialog).toContainText('Flame-Grilled Burger')
    await page.keyboard.press('Escape')
    await expect(adDialog).toHaveCount(0)

    await page.goto('/work?creative=artisan-burger-commercial-video')
    await expect(
      creative.getByRole('button', { name: 'Cinematic Video & Visual Production' }),
    ).toHaveClass(/bg-blue-deep/)
    const filmDialog = creative.locator('[role="dialog"]')
    await expect(filmDialog).toBeVisible()
    await expect(filmDialog).toContainText('Artisanal Cheeseburger')
    await expect(filmDialog.locator('video')).toHaveCount(1)
  })
})

// ── Motion Animation Row in CurveShowcaseCard ────────────────────────────────

test.describe('Home 5-Line Showcase & Motion Work', () => {
  test('home showcase renders 5 non-overlapping labelled lines in EN and ID with >=44px motion CTA tap target at 1440px and 390px', async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport)
      await page.goto('/')

      const hasOverflowEn = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(hasOverflowEn).toBe(false)

      const rowDigital = page.getByTestId('curve-row-digital')
      const rowRaw = page.getByTestId('curve-row-raw-visuals')
      const rowPostReady = page.getByTestId('curve-row-post-ready')
      const rowFilms = page.getByTestId('curve-row-films')
      const rowMotion = page.getByTestId('curve-row-motion')

      await expect(rowDigital.locator('.cs-head-eyebrow')).toHaveText('01')
      await expect(rowDigital.locator('.cs-head-title')).toHaveText('Systems and Websites')
      await expect(rowDigital.locator('.cs-head-desc')).toHaveText(
        'Websites and business systems I built.',
      )
      await expect(rowRaw.locator('.cs-head-eyebrow')).toHaveText('02 · Ad asset creation')
      await expect(rowRaw.locator('.cs-head-title')).toHaveText('Raw visuals')
      await expect(rowRaw.locator('.cs-head-desc')).toHaveText(
        'Clean visuals, before copy and layout.',
      )
      await expect(rowPostReady.locator('.cs-head-eyebrow')).toHaveText('03 · Ad asset creation')
      await expect(rowPostReady.locator('.cs-head-title')).toHaveText('Post-ready assets')
      await expect(rowPostReady.locator('.cs-head-desc')).toHaveText(
        'Finished carousels with copy and layout.',
      )
      await expect(rowFilms.locator('.cs-head-eyebrow')).toHaveText('04')
      await expect(rowFilms.locator('.cs-head-title')).toHaveText('Cinematic films')
      await expect(rowFilms.locator('.cs-head-desc')).toHaveText('Short product films.')
      await expect(rowMotion.locator('.cs-head-eyebrow')).toHaveText('05')
      await expect(rowMotion.locator('.cs-head-title')).toHaveText('Motion animation')
      await expect(rowMotion.locator('.cs-head-desc')).toHaveText('Incoming Projects')

      await expect(rowMotion).toHaveAttribute('id', 'motion-work')
      const motionMount = rowMotion.getByTestId('motion-source-mount')
      await expect(motionMount).toHaveText('Incoming Projects')
      await expect(motionMount.locator('article')).toHaveCount(0)
      await expect(rowMotion.locator('.cs-badge')).toHaveCount(0)
      await expect(rowMotion.locator('.cs-side')).toHaveCount(0)
      await expect(rowMotion.locator('.cs-btn')).toHaveCount(0)

      // Check non-overlapping vertical order of all 5 rows
      const boxes = await Promise.all([
        rowDigital.boundingBox(),
        rowRaw.boundingBox(),
        rowPostReady.boundingBox(),
        rowFilms.boundingBox(),
        rowMotion.boundingBox(),
      ])
      for (const box of boxes) {
        expect(box).not.toBeNull()
      }
      for (let i = 0; i < boxes.length - 1; i++) {
        expect(boxes[i]!.y + boxes[i]!.height).toBeLessThanOrEqual(boxes[i + 1]!.y + 1)
      }

      // Request Motion Animation button tap target >= 44px
      const ctaBtn = rowMotion.getByRole('button', { name: 'Request Motion Animation' })
      const ctaBox = await ctaBtn.boundingBox()
      expect(ctaBox).not.toBeNull()
      expect(ctaBox!.height).toBeGreaterThanOrEqual(44)
    }

    // Verify Indonesian headings on home page at 375px with zero horizontal overflow
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    await page
      .locator('header button[aria-label="Switch language to Indonesian"]')
      .first()
      .click()
    await expect(page.getByTestId('curve-row-digital').locator('.cs-head-title')).toHaveText(
      'Sistem dan Website',
    )
    await expect(page.getByTestId('curve-row-digital').locator('.cs-head-desc')).toHaveText(
      'Website dan sistem bisnis yang saya bangun.',
    )
    await expect(page.getByTestId('curve-row-raw-visuals').locator('.cs-head-eyebrow')).toHaveText(
      '02 · Aset iklan',
    )
    await expect(page.getByTestId('curve-row-raw-visuals').locator('.cs-head-title')).toHaveText(
      'Visual mentah',
    )
    await expect(page.getByTestId('curve-row-post-ready').locator('.cs-head-eyebrow')).toHaveText(
      '03 · Aset iklan',
    )
    await expect(page.getByTestId('curve-row-post-ready').locator('.cs-head-title')).toHaveText(
      'Aset siap posting',
    )
    await expect(page.getByTestId('curve-row-films').locator('.cs-head-title')).toHaveText(
      'Film sinematik',
    )
    await expect(page.getByTestId('curve-row-motion').locator('.cs-head-title')).toHaveText(
      'Animasi motion',
    )
    await expect(page.getByTestId('curve-row-motion').locator('.cs-head-desc')).toHaveText(
      'Proyek Mendatang',
    )
    await expect(page.getByTestId('motion-source-mount')).toHaveText(
      'Proyek Mendatang',
    )
    await expect(page.getByTestId('motion-source-mount').locator('article')).toHaveCount(0)
    await expect(page.getByTestId('curve-row-motion').locator('.cs-badge')).toHaveCount(0)
    const hasOverflow375Id = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(hasOverflow375Id).toBe(false)
  })

  test('/work keeps the 3-row showcase layout, renders plain Incoming Projects placeholder without cards, and Request Motion Animation preselects Motion Animation in inquiry form', async ({
    page,
  }) => {
    await page.goto('/work')
    const rowDigital = page.getByTestId('curve-row-digital')
    const rowCreative = page.getByTestId('curve-row-creative')
    const rowMotion = page.getByTestId('curve-row-motion')
    await expect(rowDigital.locator('.cs-title')).toHaveText('SerbaPremi Storefront')
    await expect(rowCreative.locator('.cs-title')).toHaveText('Hanasui Cosmetics')

    await rowMotion.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowLeft')
    await expect(rowDigital.locator('.cs-title')).toHaveText('SerbaPremi Storefront')
    await expect(rowCreative.locator('.cs-title')).toHaveText('Hanasui Cosmetics')
    await expect(rowMotion.getByTestId('motion-source-mount')).toHaveText(
      'Incoming Projects',
    )
    await expect(rowMotion.getByTestId('motion-source-mount').locator('article')).toHaveCount(0)

    // Switch language to Indonesian and verify copy & no horizontal overflow
    await page
      .locator('header button[aria-label="Switch language to Indonesian"]')
      .first()
      .click()
    await expect(rowMotion.locator('.cs-cap')).toHaveText('Studi animasi motion saya')
    await expect(rowMotion.getByTestId('motion-source-mount')).toHaveText('Proyek Mendatang')
    const hasOverflowId = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(hasOverflowId).toBe(false)

    // Switch back to English and click Request Motion Animation -> preselects Motion Animation in #contact
    await page
      .locator('header button[aria-label="Ganti bahasa ke Bahasa Inggris"]')
      .first()
      .click()
    await rowMotion.getByRole('button', { name: 'Request Motion Animation' }).click()
    await expect(page).toHaveURL(/\/#contact$/)
    await expect(page.locator('#contact')).toContainText('Motion Animation')
  })
})

// ── Process ──────────────────────────────────────────────────────────────────

test.describe('Process', () => {
  test('renders the five-step collaboration framework', async ({ page }) => {
    await page.goto('/')
    const process = page.locator('#process')
    for (const step of ['Discover', 'Define', 'Create', 'Refine', 'Deliver']) {
      await expect(process.locator('h3', { hasText: step })).toBeVisible()
    }
  })
})

// ── AI Workflow ──────────────────────────────────────────────────────────────

test.describe('AI Workflow', () => {
  test('renders the four AI workflow steps', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('#ai-workflow')
    await expect(section.locator('h2')).toContainText('How I work with AI')
    for (const step of [
      'Brief → structured spec',
      'AI drafts, I direct',
      'Human review gates',
      'You own everything',
    ]) {
      await expect(section.locator('h3', { hasText: step })).toBeVisible()
    }
  })
})

// ── Founder / Training ───────────────────────────────────────────────────────

test.describe('Training', () => {
  test('presents Anthropic courses as training, not verified credentials', async ({ page }) => {
    await page.goto('/')
    const founder = page.locator('#founder')
    await expect(founder.getByText('Anthropic courses completed')).toBeVisible()
    await expect(founder.getByText('Anthropic Academy').first()).toBeVisible()
    await expect(founder.getByText('Verified Credentials')).toHaveCount(0)
  })
})

// ── Contact / Project Inquiry ────────────────────────────────────────────────

test.describe('Contact & Project Inquiry', () => {
  test('renders interactive project scope builder and direct email link', async ({ page }) => {
    await page.goto('/')
    const cta = page.locator('#contact')
    await expect(cta.locator('h2')).toContainText('Tell me about your business')
    await expect(
      cta.getByRole('button', { name: /Send Inquiry via Email \(legacyasphere@gmail\.com\)/ }),
    ).toBeVisible()
  })
})

// ── Footer ───────────────────────────────────────────────────────────────────

test.describe('Footer', () => {
  test('renders the studio structure and real channels', async ({ page }) => {
    await page.goto('/')
    const footer = page.locator('footer')
    await expect(footer.getByText('Studio', { exact: true })).toBeVisible()
    await expect(footer.getByText('Inquire by Service', { exact: true })).toBeVisible()
    await expect(footer.getByText('Direct Contact', { exact: true })).toBeVisible()
    await expect(footer.locator('a', { hasText: 'WhatsApp Business' })).toHaveAttribute(
      'href',
      /wa\.me\/6285156862140/,
    )
  })
})

// ── Language Toggle (EN | ID) ────────────────────────────────────────────────

test.describe('Language Toggle', () => {
  test('defaults to English H1, switches to Indonesian H1 with lang="id", survives navigation to /work, and persists across reload', async ({
    page,
  }) => {
    await page.goto('/')
    const h1 = page.locator('h1')
    await expect(h1).toContainText('Business systems.')
    await expect(h1).toContainText('Brand visuals.')
    await expect(h1).toContainText('One AI-native studio.')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    const toggleBtn = page.locator(
      'header button[aria-label="Switch language to Indonesian"]',
    )
    await expect(toggleBtn).toBeVisible()
    await toggleBtn.click()

    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await expect(h1).toContainText('Sistem bisnis.')
    await expect(h1).toContainText('Visual brand.')
    await expect(h1).toContainText('Satu studio AI-native.')

    // Navigate to /work via "Lihat semua karya" and verify Indonesian persists
    await page.locator('#work a.btn-primary', { hasText: 'Lihat semua karya' }).click()
    await expect(page).toHaveURL(/\/work$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await expect(page.locator('main h1')).toHaveText('Karya pilihan')
    await expect(page).toHaveTitle('Karya pilihan | Legacya Sphere')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await expect(page.locator('main h1')).toHaveText('Karya pilihan')
  })

  test('builds the WhatsApp inquiry link in Indonesian after choosing ID', async ({
    page,
  }) => {
    await page.goto('/')
    await page
      .locator('header button[aria-label="Switch language to Indonesian"]')
      .click()

    await page.evaluate(() => {
      window.addEventListener(
        'click',
        (e) => {
          const anchor = (e.target as HTMLElement).closest('a')
          if (anchor && anchor.href.includes('wa.me')) {
            e.preventDefault()
            ;(window as unknown as { __waHref?: string }).__waHref = anchor.href
          }
        },
        true,
      )
    })

    const cta = page.locator('#contact')
    await cta.locator('#scoper-name').fill('Budi Santoso')
    await cta.locator('#scoper-company').fill('Nusantara Retail')
    await cta.locator('#scoper-contact').fill('+62 812-3456-7890')
    await cta.getByRole('button', { name: /Kirim via WhatsApp/ }).click()

    const waHref = await page.evaluate(
      () => (window as unknown as { __waHref?: string }).__waHref ?? '',
    )
    expect(waHref).toContain('https://wa.me/6285156862140?text=')
    const decodedText = decodeURIComponent(waHref.split('?text=')[1] ?? '')
    expect(decodedText).toContain('Halo Yoga (Legacya Sphere),')
    expect(decodedText).toContain('Layanan yang Diminati: Pengalaman Digital & Sistem Bisnis')
    expect(decodedText).toContain('Tujuan Utama:')
    expect(decodedText).toContain('Budi Santoso')
  })

  test('language toggle is at least 44 px tall on phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const toggleBtn = page
      .locator('header button[aria-label="Switch language to Indonesian"]')
      .first()
    await expect(toggleBtn).toBeVisible()
    const box = await toggleBtn.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeGreaterThanOrEqual(44)
  })
})
