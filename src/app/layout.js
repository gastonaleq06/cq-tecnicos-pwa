import ServiceWorkerRegister from '@/components/ServiceWorkerRegister'
import './globals.css'

export const metadata = {
  title: 'CQ Técnicos',
  description: 'App para técnicos de campo — CQ Ingeniería en Climatización',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'CQ Técnicos',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#FF7900',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-gray-50 text-gray-900 min-h-screen">
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  )
}
