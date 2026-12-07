import { expect, test } from '@playwright/test'

test('Owner creates a meeting type, Guest books it, and Owner sees the booking', async ({
  page,
}) => {
  const meetingTypeName = `E2E Консультация ${Date.now()}`
  const guestName = 'Анна'
  const guestEmail = 'anna@example.com'

  await page.goto('/owner')

  await page.getByRole('textbox', { name: 'Название' }).fill(meetingTypeName)
  await page.getByRole('combobox', { name: 'Длительность, минут' }).selectOption('45')
  await page.getByRole('button', { name: 'Создать Тип встречи' }).click()

  await expect(page.getByText('Тип встречи создан')).toBeVisible()

  await page.goto('/booking')

  await page.getByRole('radio', { name: new RegExp(meetingTypeName) }).check()

  const timeChoices = page.getByRole('group', { name: 'Выберите время' }).getByRole('radio')
  await expect(timeChoices.first()).toBeVisible()
  await timeChoices.first().check()

  await page.getByRole('textbox', { name: 'Имя' }).fill(guestName)
  await page.getByRole('textbox', { name: 'Email' }).fill(guestEmail)
  await page.getByRole('button', { name: 'Подтвердить запись' }).click()

  await expect(page.getByRole('heading', { name: 'Запись подтверждена' })).toBeVisible()
  await expect(page.getByText(meetingTypeName)).toBeVisible()

  await page.goto('/owner')

  await expect(page.getByText(meetingTypeName).last()).toBeVisible()
  await expect(page.getByText(`${guestName}, ${guestEmail}`)).toBeVisible()
})
