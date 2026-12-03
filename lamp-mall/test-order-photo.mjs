import { chromium } from 'playwright-core'
const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true })
const page = await browser.newPage()
await page.goto('http://127.0.0.1:5173/admin/#/orders/new', { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
if (await page.locator('#login-phone').count()) {
  await page.locator('.demo-account').first().click()
  await page.waitForTimeout(700)
  await page.goto('http://127.0.0.1:5173/admin/#/orders/new', { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
}
console.log(JSON.stringify({ photoField: await page.getByText('订单照片地址').count(), labels: await page.locator('.field label').allInnerTexts() }))
await browser.close()
