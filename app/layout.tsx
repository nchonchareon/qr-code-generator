import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'QR Code Generator - Modern QR Creator',
  description: 'Create beautiful, customizable QR codes with frame text, color options, and export to PNG/SVG',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
