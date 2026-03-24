import './globals.css'

export const metadata = {
  title: 'AutoAnalitika.mk - Авто аналитика за Македонија',
  description: 'Прва платформа за авто аналитика во Северна Македонија. Дознај ја вистинската вредност на твојот автомобил.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="mk">
      <body>{children}</body>
    </html>
  )
}
