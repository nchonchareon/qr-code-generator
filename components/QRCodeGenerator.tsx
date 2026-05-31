'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import QRCode from 'qrcode'
import {
  sanitizeInput,
  sanitizeUrl,
  validateImageUpload,
  validateTextLength,
  isValidHexColor,
  SOCIAL_PLATFORMS,
  type SocialPlatform,
} from '@/lib/security'

type InputType = 'social' | 'wifi' | 'vcard'
type FrameStyle = 'none' | 'classic' | 'rounded' | 'banner' | 'badge' | 'ticket'
type ExportFormat = 'png' | 'svg'

interface WifiConfig {
  ssid: string
  password: string
  encryption: 'WPA' | 'WEP' | 'nopass'
}

interface VCardConfig {
  firstName: string
  lastName: string
  phone: string
  email: string
  organization: string
  url: string
  linkedin: string
  line: string
  facebook: string
  instagram: string
  twitter: string
  youtube: string
  tiktok: string
  github: string
}

interface QRSettings {
  inputType: InputType
  socialPlatform: SocialPlatform
  socialUrl: string
  text: string
  wifi: WifiConfig
  vcard: VCardConfig
  foreground: string
  background: string
  size: number
  frameStyle: FrameStyle
  frameText: string
  errorCorrection: 'L' | 'M' | 'Q' | 'H'
  logoUrl: string
  logoSize: number
}

const defaultSettings: QRSettings = {
  inputType: 'social',
  socialPlatform: 'website',
  socialUrl: 'https://example.com',
  text: '',
  wifi: { ssid: '', password: '', encryption: 'WPA' },
  vcard: { firstName: '', lastName: '', phone: '', email: '', organization: '', url: '', linkedin: '', line: '', facebook: '', instagram: '', twitter: '', youtube: '', tiktok: '', github: '' },
  foreground: '#000000',
  background: '#ffffff',
  size: 300,
  frameStyle: 'none',
  frameText: '',
  errorCorrection: 'H',
  logoUrl: '',
  logoSize: 60,
}

const frameStyleLabels: Record<FrameStyle, string> = {
  none: 'None',
  classic: 'Classic',
  rounded: 'Rounded',
  banner: 'Banner',
  badge: 'Badge',
  ticket: 'Ticket',
}

const PlatformIcon = ({ platform }: { platform: SocialPlatform }) => {
  const icons: Record<SocialPlatform, string> = {
    website: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z',
    facebook: 'M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z',
    instagram: 'M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 01-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 017.8 2m-.2 2A3.6 3.6 0 004 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 003.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5M12 7a5 5 0 110 10 5 5 0 010-10m0 2a3 3 0 100 6 3 3 0 000-6z',
    linkedin: 'M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2zM4 2a2 2 0 110 4 2 2 0 010-4z',
    line: 'M12 2C6.48 2 2 5.82 2 10.5c0 3.67 3.12 6.77 7.35 7.85-.1.85-.38 2.65-.43 3.06-.08.6.22.6.47.43.19-.13 2.7-1.84 3.79-2.58.56.07 1.13.11 1.72.11 5.52 0 10-3.82 10-8.5S17.52 2 12 2z',
    twitter: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
    tiktok: 'M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34c3.51 0 6.34-2.83 6.34-6.34V9.13a8.28 8.28 0 004.76 1.51V7.2a4.83 4.83 0 01-1-.51z',
    youtube: 'M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33A2.78 2.78 0 003.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.25 29 29 0 00-.46-5.43zM9.75 15.02V8.48l5.75 3.27-5.75 3.27z',
    github: 'M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z',
    email: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6',
    phone: 'M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z',
    sms: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
    whatsapp: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z',
    telegram: 'M21.198 2.433a2.242 2.242 0 00-1.085.544L2.32 17.643l-.673 3.398 3.472-.715 6.92 5.337a2.242 2.242 0 003.177-.892l3.668-16.17a2.242 2.242 0 00-2.686-2.779zM9.17 14.842l-.063 2.273 1.024-1.024 4.988-2.589-5.949 1.34zm8.653-8.653l-7.773 6.056 3.32-4.93-2.664 4.658-3.158-3.158 7.276-2.62z',
  }

  return (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d={icons[platform]} />
    </svg>
  )
}

export default function QRCodeGenerator() {
  const [settings, setSettings] = useState<QRSettings>(defaultSettings)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [imageError, setImageError] = useState<string>('')
  const [imageSuccess, setImageSuccess] = useState<string>('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const getQRContent = useCallback((): string => {
    switch (settings.inputType) {
      case 'social':
        return sanitizeUrl(settings.socialUrl) || ''
      case 'wifi':
        return `WIFI:T:${settings.wifi.encryption};S:${sanitizeInput(settings.wifi.ssid)};P:${sanitizeInput(settings.wifi.password)};;`
      case 'vcard':
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `N:${sanitizeInput(settings.vcard.lastName)};${sanitizeInput(settings.vcard.firstName)}`,
          `FN:${sanitizeInput(settings.vcard.firstName)} ${sanitizeInput(settings.vcard.lastName)}`,
          `TEL:${sanitizeInput(settings.vcard.phone)}`,
          `EMAIL:${sanitizeInput(settings.vcard.email)}`,
          `ORG:${sanitizeInput(settings.vcard.organization)}`,
          `URL:${sanitizeUrl(settings.vcard.url)}`,
          settings.vcard.linkedin ? `X-SOCIAL-LINKEDIN:${sanitizeUrl(settings.vcard.linkedin)}` : '',
          settings.vcard.line ? `X-SOCIAL-LINE:${sanitizeUrl(settings.vcard.line)}` : '',
          settings.vcard.facebook ? `X-SOCIAL-FACEBOOK:${sanitizeUrl(settings.vcard.facebook)}` : '',
          settings.vcard.instagram ? `X-SOCIAL-INSTAGRAM:${sanitizeUrl(settings.vcard.instagram)}` : '',
          settings.vcard.twitter ? `X-SOCIAL-TWITTER:${sanitizeUrl(settings.vcard.twitter)}` : '',
          settings.vcard.youtube ? `X-SOCIAL-YOUTUBE:${sanitizeUrl(settings.vcard.youtube)}` : '',
          settings.vcard.tiktok ? `X-SOCIAL-TIKTOK:${sanitizeUrl(settings.vcard.tiktok)}` : '',
          settings.vcard.github ? `X-SOCIAL-GITHUB:${sanitizeUrl(settings.vcard.github)}` : '',
          'END:VCARD',
        ].filter(Boolean).join('\n')
      default:
        return settings.text
    }
  }, [settings])

  const generateQR = useCallback(async () => {
    const content = getQRContent()
    if (!content.trim()) return

    const textCheck = validateTextLength(content)
    if (!textCheck.valid) {
      console.error(textCheck.error)
      return
    }

    setIsGenerating(true)
    try {
      const canvas = document.createElement('canvas')
      await QRCode.toCanvas(canvas, content, {
        width: settings.size,
        margin: 2,
        color: {
          dark: isValidHexColor(settings.foreground) ? settings.foreground : '#000000',
          light: isValidHexColor(settings.background) ? settings.background : '#ffffff',
        },
        errorCorrectionLevel: settings.errorCorrection,
      })

      if (settings.logoUrl) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve()
            img.onerror = () => reject(new Error('Failed to load logo'))
            img.src = settings.logoUrl
          })

          const logoMaxSize = (settings.size * settings.logoSize) / 100
          const ratio = Math.min(logoMaxSize / img.width, logoMaxSize / img.height)
          const logoW = img.width * ratio
          const logoH = img.height * ratio
          const logoX = (canvas.width - logoW) / 2
          const logoY = (canvas.height - logoH) / 2

          ctx.fillStyle = isValidHexColor(settings.background) ? settings.background : '#ffffff'
          ctx.fillRect(logoX - 6, logoY - 6, logoW + 12, logoH + 12)
          ctx.drawImage(img, logoX, logoY, logoW, logoH)
        }
      }

      const dataUrl = canvas.toDataURL('image/png')
      setQrDataUrl(dataUrl)
    } catch (err) {
      console.error('Error generating QR code:', err)
    } finally {
      setIsGenerating(false)
    }
  }, [settings, getQRContent])

  useEffect(() => {
    const timeout = setTimeout(() => {
      generateQR()
    }, 300)
    return () => clearTimeout(timeout)
  }, [generateQR])

  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImageError('')
    setImageSuccess('')

    const validation = await validateImageUpload(file)
    if (!validation.valid) {
      setImageError(validation.errors.join('. '))
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setSettings(prev => ({ ...prev, logoUrl: reader.result as string }))
      setImageSuccess(`${file.name} (${(file.size / 1024).toFixed(1)}KB) uploaded`)
    }
    reader.readAsDataURL(file)
  }, [])

  const removeLogo = useCallback(() => {
    setSettings(prev => ({ ...prev, logoUrl: '' }))
    setImageError('')
    setImageSuccess('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [])

  const exportPNG = useCallback(() => {
    if (!qrDataUrl) return
    const link = document.createElement('a')
    link.download = 'qrcode.png'
    link.href = qrDataUrl
    link.click()
  }, [qrDataUrl])

  const exportSVG = useCallback(async () => {
    const content = getQRContent()
    if (!content.trim()) return
    try {
      const svgString = await QRCode.toString(content, {
        type: 'svg',
        width: settings.size,
        margin: 2,
        color: {
          dark: isValidHexColor(settings.foreground) ? settings.foreground : '#000000',
          light: isValidHexColor(settings.background) ? settings.background : '#ffffff',
        },
        errorCorrectionLevel: settings.errorCorrection,
      })
      const blob = new Blob([svgString], { type: 'image/svg+xml' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.download = 'qrcode.svg'
      link.href = url
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Error exporting SVG:', err)
    }
  }, [settings, getQRContent])

  const updateSetting = <K extends keyof QRSettings>(key: K, value: QRSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const updateWifi = (key: keyof WifiConfig, value: string) => {
    setSettings(prev => ({ ...prev, wifi: { ...prev.wifi, [key]: value } }))
  }

  const updateVCard = (key: keyof VCardConfig, value: string) => {
    setSettings(prev => ({ ...prev, vcard: { ...prev.vcard, [key]: value } }))
  }

  const platformEntries = Object.entries(SOCIAL_PLATFORMS) as [SocialPlatform, typeof SOCIAL_PLATFORMS[SocialPlatform]][]

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="py-6 px-4 md:py-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <svg className="w-7 h-7 md:w-8 md:h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white">QR Code Generator</h1>
          </div>
          <p className="text-white/80 text-base md:text-lg max-w-2xl mx-auto">
            Create beautiful, customizable QR codes with social links, logo overlay & modern design
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-4 pb-12">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">

            {/* Left Panel - Settings */}
            <div className="glass-card rounded-3xl p-5 md:p-8 space-y-6">
              <h2 className="text-xl md:text-2xl font-bold text-slate-800 flex items-center gap-2">
                <svg className="w-6 h-6 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Settings
              </h2>

              {/* Input Type Tabs */}
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-3">Input Type</label>
                <div className="flex flex-wrap gap-2">
                  {(['social', 'wifi', 'vcard'] as InputType[]).map(type => (
                    <button
                      key={type}
                      onClick={() => updateSetting('inputType', type)}
                      className={`px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
                        settings.inputType === type
                          ? 'tab-active'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {type === 'social' ? 'Social / Link' : type.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {/* Social Media Input */}
                {settings.inputType === 'social' && (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-3">Platform</label>
                      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                        {platformEntries.map(([key, platform]) => (
                          <button
                            key={key}
                            onClick={() => {
                              updateSetting('socialPlatform', key)
                              updateSetting('socialUrl', platform.placeholder)
                            }}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl text-xs font-medium transition-all ${
                              settings.socialPlatform === key
                                ? 'tab-active'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title={platform.label}
                          >
                            <PlatformIcon platform={key} />
                            <span className="truncate w-full text-center">{platform.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">
                        {SOCIAL_PLATFORMS[settings.socialPlatform].label} URL
                      </label>
                      <input
                        type="url"
                        value={settings.socialUrl}
                        onChange={(e) => updateSetting('socialUrl', e.target.value)}
                        placeholder={SOCIAL_PLATFORMS[settings.socialPlatform].placeholder}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800"
                      />
                    </div>
                  </>
                )}

                {/* WiFi Input */}
                {settings.inputType === 'wifi' && (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Network Name (SSID)</label>
                      <input type="text" value={settings.wifi.ssid} onChange={(e) => updateWifi('ssid', e.target.value)} placeholder="My WiFi Network" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Password</label>
                      <input type="text" value={settings.wifi.password} onChange={(e) => updateWifi('password', e.target.value)} placeholder="WiFi Password" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Encryption</label>
                      <select value={settings.wifi.encryption} onChange={(e) => updateWifi('encryption', e.target.value)} className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800">
                        <option value="WPA">WPA/WPA2</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">None</option>
                      </select>
                    </div>
                  </>
                )}

                {/* vCard Input */}
                {settings.inputType === 'vcard' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-slate-600 mb-2">First Name</label>
                        <input type="text" value={settings.vcard.firstName} onChange={(e) => updateVCard('firstName', e.target.value)} placeholder="John" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-600 mb-2">Last Name</label>
                        <input type="text" value={settings.vcard.lastName} onChange={(e) => updateVCard('lastName', e.target.value)} placeholder="Doe" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Phone</label>
                      <input type="tel" value={settings.vcard.phone} onChange={(e) => updateVCard('phone', e.target.value)} placeholder="+66 123 456 789" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Email</label>
                      <input type="email" value={settings.vcard.email} onChange={(e) => updateVCard('email', e.target.value)} placeholder="john@example.com" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Organization</label>
                      <input type="text" value={settings.vcard.organization} onChange={(e) => updateVCard('organization', e.target.value)} placeholder="Company Name" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Website</label>
                      <input type="url" value={settings.vcard.url} onChange={(e) => updateVCard('url', e.target.value)} placeholder="https://example.com" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                    </div>

                    {/* Social Links Section */}
                    <div className="border-t border-slate-200 pt-4 mt-2">
                      <label className="block text-sm font-semibold text-slate-600 mb-3 flex items-center gap-2">
                        <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                        </svg>
                        Social Links
                        <span className="text-xs text-slate-400 font-normal">(Optional)</span>
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><PlatformIcon platform="linkedin" /></span>
                          <input type="url" value={settings.vcard.linkedin} onChange={(e) => updateVCard('linkedin', e.target.value)} placeholder="linkedin.com/in/username" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500"><PlatformIcon platform="line" /></span>
                          <input type="url" value={settings.vcard.line} onChange={(e) => updateVCard('line', e.target.value)} placeholder="line.me/R/ti/p/@username" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-600"><PlatformIcon platform="facebook" /></span>
                          <input type="url" value={settings.vcard.facebook} onChange={(e) => updateVCard('facebook', e.target.value)} placeholder="facebook.com/username" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-pink-500"><PlatformIcon platform="instagram" /></span>
                          <input type="url" value={settings.vcard.instagram} onChange={(e) => updateVCard('instagram', e.target.value)} placeholder="instagram.com/username" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-800"><PlatformIcon platform="twitter" /></span>
                          <input type="url" value={settings.vcard.twitter} onChange={(e) => updateVCard('twitter', e.target.value)} placeholder="x.com/username" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-red-600"><PlatformIcon platform="youtube" /></span>
                          <input type="url" value={settings.vcard.youtube} onChange={(e) => updateVCard('youtube', e.target.value)} placeholder="youtube.com/@channel" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-800"><PlatformIcon platform="tiktok" /></span>
                          <input type="url" value={settings.vcard.tiktok} onChange={(e) => updateVCard('tiktok', e.target.value)} placeholder="tiktok.com/@username" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-700"><PlatformIcon platform="github" /></span>
                          <input type="url" value={settings.vcard.github} onChange={(e) => updateVCard('github', e.target.value)} placeholder="github.com/username" className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800 text-sm" />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Image Upload */}
              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-600 mb-3 flex items-center gap-2">
                  <svg className="w-4 h-4 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Logo Overlay (Optional)
                  <span className="text-xs text-slate-400 font-normal">Max 2MB</span>
                </h3>

                <div className="flex items-center gap-4">
                  <label className="flex-1 cursor-pointer">
                    <div className="upload-zone flex flex-col items-center justify-center gap-2 py-4 px-6 border-2 border-dashed border-slate-300 rounded-2xl hover:border-violet-400 hover:bg-violet-50/50 transition-all">
                      <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <span className="text-sm text-slate-500">Click to upload image</span>
                      <span className="text-xs text-slate-400">PNG, JPG, GIF, WebP - Max 2MB</span>
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/jpg,image/gif,image/webp" onChange={handleImageUpload} className="hidden" />
                  </label>

                  {settings.logoUrl && (
                    <div className="relative flex-shrink-0">
                      <img src={settings.logoUrl} alt="Logo preview" className="w-16 h-16 rounded-xl object-cover border-2 border-slate-200" />
                      <button onClick={removeLogo} className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 transition-colors shadow-lg">
                        x
                      </button>
                    </div>
                  )}
                </div>

                {imageError && (
                  <div className="mt-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 flex items-center gap-2">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {imageError}
                  </div>
                )}

                {imageSuccess && !imageError && (
                  <div className="mt-2 px-3 py-2 bg-green-50 border border-green-200 rounded-xl text-xs text-green-600 flex items-center gap-2">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {imageSuccess}
                  </div>
                )}

                {settings.logoUrl && (
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Logo Size: {settings.logoSize}%
                    </label>
                    <input
                      type="range"
                      min="20"
                      max="40"
                      value={settings.logoSize}
                      onChange={(e) => updateSetting('logoSize', Number(e.target.value))}
                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-gradient-to-r from-pink-400 to-violet-500"
                    />
                  </div>
                )}
              </div>

              {/* Color Settings */}
              <div className="border-t border-slate-200 pt-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-2">Foreground</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={settings.foreground} onChange={(e) => updateSetting('foreground', e.target.value)} className="w-10 h-10" />
                      <input type="text" value={settings.foreground} onChange={(e) => updateSetting('foreground', e.target.value)} className="flex-1 px-3 py-2 rounded-lg border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none text-sm font-mono text-slate-700" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-2">Background</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={settings.background} onChange={(e) => updateSetting('background', e.target.value)} className="w-10 h-10" />
                      <input type="text" value={settings.background} onChange={(e) => updateSetting('background', e.target.value)} className="flex-1 px-3 py-2 rounded-lg border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none text-sm font-mono text-slate-700" />
                    </div>
                  </div>
                </div>

                {/* Color Presets */}
                <div className="mt-3">
                  <label className="block text-xs font-semibold text-slate-500 mb-2">Presets</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { fg: '#000000', bg: '#ffffff', label: 'Classic' },
                      { fg: '#ffffff', bg: '#000000', label: 'Dark' },
                      { fg: '#1e40af', bg: '#dbeafe', label: 'Blue' },
                      { fg: '#7c3aed', bg: '#ede9fe', label: 'Purple' },
                      { fg: '#059669', bg: '#d1fae5', label: 'Green' },
                      { fg: '#dc2626', bg: '#fee2e2', label: 'Red' },
                      { fg: '#ea580c', bg: '#fff7ed', label: 'Orange' },
                      { fg: '#0891b2', bg: '#cffafe', label: 'Cyan' },
                    ].map(preset => (
                      <button key={preset.label} onClick={() => { updateSetting('foreground', preset.fg); updateSetting('background', preset.bg) }} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors text-xs font-medium text-slate-600">
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ background: `linear-gradient(135deg, ${preset.fg} 50%, ${preset.bg} 50%)` }} />
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Size + Error Correction */}
              <div className="border-t border-slate-200 pt-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-2">QR Code Size: <span className="text-violet-600">{settings.size}px</span></label>
                  <input type="range" min="150" max="500" value={settings.size} onChange={(e) => updateSetting('size', Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gradient-to-r from-sky-400 to-violet-500" />
                  <div className="flex justify-between text-xs text-slate-400 mt-1"><span>150px</span><span>500px</span></div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-2">Error Correction</label>
                  <div className="flex gap-2">
                    {(['L', 'M', 'Q', 'H'] as const).map(level => (
                      <button key={level} onClick={() => updateSetting('errorCorrection', level)} className={`flex-1 py-2 rounded-xl font-medium text-sm transition-all ${settings.errorCorrection === level ? 'tab-active' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                        {level}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-slate-400 mt-1"><span>Low 7%</span><span>H 30% {settings.logoUrl ? '(recommended)' : ''}</span></div>
                </div>
              </div>

              {/* Frame Settings */}
              <div className="border-t border-slate-200 pt-6">
                <label className="block text-sm font-semibold text-slate-600 mb-3">Frame Style</label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(frameStyleLabels) as FrameStyle[]).map(style => (
                    <button key={style} onClick={() => updateSetting('frameStyle', style)} className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${settings.frameStyle === style ? 'tab-active' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      {frameStyleLabels[style]}
                    </button>
                  ))}
                </div>
                {settings.frameStyle !== 'none' && (
                  <div className="mt-3">
                    <label className="block text-sm font-semibold text-slate-600 mb-2">Frame Text</label>
                    <input type="text" value={settings.frameText} onChange={(e) => updateSetting('frameText', sanitizeInput(e.target.value))} placeholder="Scan Me!" className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-violet-500 focus:ring-0 outline-none transition-colors bg-white text-slate-800" />
                  </div>
                )}
              </div>
            </div>

            {/* Right Panel - Preview & Export */}
            <div className="glass-card rounded-3xl p-5 md:p-8 space-y-6">
              <h2 className="text-xl md:text-2xl font-bold text-slate-800 flex items-center gap-2">
                <svg className="w-6 h-6 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Preview
              </h2>

              {/* QR Preview */}
              <div className="flex items-center justify-center min-h-[350px] md:min-h-[400px] bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 relative overflow-hidden">
                {isGenerating ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm text-slate-500">Generating...</span>
                  </div>
                ) : qrDataUrl ? (
                  <div className="flex flex-col items-center">
                    {settings.frameStyle !== 'none' ? (
                      <div className={`frame-${settings.frameStyle}`} style={{ color: settings.foreground }}>
                        {settings.frameText && (settings.frameStyle === 'classic' || settings.frameStyle === 'rounded' || settings.frameStyle === 'badge' || settings.frameStyle === 'ticket') && (
                          <div className="text-center font-bold text-sm md:text-base mb-2" style={{ color: settings.foreground }}>{settings.frameText}</div>
                        )}
                        {settings.frameText && settings.frameStyle === 'banner' && (
                          <>
                            <div className="text-center font-bold text-sm md:text-base mb-2" style={{ color: settings.foreground }}>{settings.frameText}</div>
                          </>
                        )}
                        <img src={qrDataUrl} alt="QR Code" className="max-w-full h-auto" style={{ maxWidth: settings.size }} />
                        {settings.frameText && settings.frameStyle === 'banner' && (
                          <div className="text-center font-bold text-sm md:text-base mt-2" style={{ color: settings.foreground }}>{settings.frameText}</div>
                        )}
                      </div>
                    ) : (
                      <img src={qrDataUrl} alt="QR Code" className="max-w-full h-auto rounded-xl shadow-lg" style={{ maxWidth: settings.size }} />
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 text-slate-400">
                    <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                    </svg>
                    <span className="text-sm">Enter content to generate QR code</span>
                  </div>
                )}
              </div>

              {/* QR Info */}
              {qrDataUrl && (
                <div className="bg-gradient-to-r from-sky-50 to-violet-50 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Type:</span>
                    <span className="font-semibold text-slate-700">{settings.inputType === 'social' ? SOCIAL_PLATFORMS[settings.socialPlatform].label : settings.inputType.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Size:</span>
                    <span className="font-semibold text-slate-700">{settings.size} x {settings.size}px</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Colors:</span>
                    <span className="font-semibold text-slate-700">
                      <span className="inline-block w-4 h-4 rounded-full mr-1 align-middle border border-slate-300" style={{ background: settings.foreground }} />
                      /
                      <span className="inline-block w-4 h-4 rounded-full ml-1 align-middle border border-slate-300" style={{ background: settings.background }} />
                    </span>
                  </div>
                  {settings.logoUrl && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Logo:</span>
                      <span className="font-semibold text-green-600">Active ({settings.logoSize}%)</span>
                    </div>
                  )}
                </div>
              )}

              {/* Export Buttons */}
              <div className="space-y-3">
                <button onClick={exportPNG} disabled={!qrDataUrl} className="w-full btn-gradient text-white font-semibold py-4 px-6 rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Export as PNG
                  </span>
                </button>
                <button onClick={exportSVG} disabled={!qrDataUrl} className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold py-4 px-6 rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-500/30">
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Export as SVG
                  </span>
                </button>
              </div>

              {/* Features */}
              <div className="bg-gradient-to-r from-violet-50 to-pink-50 rounded-2xl p-5">
                <h3 className="font-bold text-slate-700 mb-3">Features</h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  {[
                    '14 social platforms + custom URL',
                    'Logo overlay with size control (Max 2MB)',
                    'Custom foreground & background colors',
                    '6 frame styles with custom text',
                    'Export to PNG & SVG formats',
                    'Responsive design for all devices',
                    'NIST & OWASP security validated',
                  ].map((feature, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-white/60 text-sm">
        <p>QR Code Generator &copy; 2026 | Built with Next.js & qrcode.js | Security: NIST + OWASP</p>
      </footer>
    </div>
  )
}
