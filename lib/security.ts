// Security utilities based on NIST SP 800-53 & OWASP Top 10 (2021)
// A03:2021 - Injection (XSS)
// A05:2021 - Security Misconfiguration
// A08:2021 - Software and Data Integrity Failures

// --- NIST SP 800-171 / OWASP Input Validation ---

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'] as const
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB (NIST SP 800-171 3.8.3 - Media Protection)

// OWASP A03:2021 - XSS Prevention: sanitize user input
export function sanitizeInput(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
}

// OWASP A03:2021 - Validate URL format (prevent javascript: protocol injection)
export function sanitizeUrl(url: string): string {
  const trimmed = url.trim()
  // Block dangerous protocols
  const dangerousProtocols = /^(javascript|data|vbscript|blob):/i
  if (dangerousProtocols.test(trimmed)) {
    return ''
  }
  return trimmed
}

// NIST SP 800-171 3.8.3 - Validate file type against whitelist
export function validateFileType(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as any)) {
    return {
      valid: false,
      error: `Invalid file type "${file.type}". Allowed: PNG, JPEG, GIF, WebP`,
    }
  }
  return { valid: true }
}

// NIST SP 800-171 3.8.3 - Validate file size
export function validateFileSize(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2)
    return {
      valid: false,
      error: `File size ${sizeMB}MB exceeds 2MB limit`,
    }
  }
  return { valid: true }
}

// Validate file by reading magic bytes (OWASP - prevent file extension spoofing)
export async function validateFileMagicBytes(file: File): Promise<{ valid: boolean; error?: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const arr = new Uint8Array(reader.result as ArrayBuffer)
      const header = Array.from(arr.slice(0, 8))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')

      // Magic bytes for allowed image types
      const magicBytes: Record<string, string[]> = {
        'image/png': ['89504e47'],
        'image/jpeg': ['ffd8ff'],
        'image/gif': ['47494638'],
        'image/webp': ['52494646'], // RIFF header
      }

      const valid = Object.values(magicBytes).some((signatures) =>
        signatures.some((sig) => header.startsWith(sig))
      )

      if (!valid) {
        resolve({ valid: false, error: 'File content does not match declared image type' })
      } else {
        resolve({ valid: true })
      }
    }
    reader.onerror = () => resolve({ valid: false, error: 'Failed to read file' })
    reader.readAsArrayBuffer(file.slice(0, 8))
  })
}

// Full image validation (combines all checks)
export async function validateImageUpload(file: File): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = []

  // Check file size
  const sizeCheck = validateFileSize(file)
  if (!sizeCheck.valid) errors.push(sizeCheck.error!)

  // Check file type
  const typeCheck = validateFileType(file)
  if (!typeCheck.valid) errors.push(typeCheck.error!)

  // Check magic bytes
  if (typeCheck.valid) {
    const magicCheck = await validateFileMagicBytes(file)
    if (!magicCheck.valid) errors.push(magicCheck.error!)
  }

  return { valid: errors.length === 0, errors }
}

// Validate text length (NIST - prevent buffer overflow / DoS)
export function validateTextLength(text: string, maxLength: number = 4296): { valid: boolean; error?: string } {
  if (text.length > maxLength) {
    return { valid: false, error: `Text exceeds maximum length of ${maxLength} characters` }
  }
  return { valid: true }
}

// Validate color hex format (OWASP A05 - Security Misconfiguration)
export function isValidHexColor(color: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color)
}

// Social media URL patterns for validation
export const SOCIAL_PLATFORMS = {
  website: { label: 'Website', placeholder: 'https://example.com', icon: 'globe' },
  facebook: { label: 'Facebook', placeholder: 'https://facebook.com/username', icon: 'facebook' },
  instagram: { label: 'Instagram', placeholder: 'https://instagram.com/username', icon: 'instagram' },
  linkedin: { label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username', icon: 'linkedin' },
  line: { label: 'LINE', placeholder: 'https://line.me/R/ti/p/@username', icon: 'line' },
  twitter: { label: 'X (Twitter)', placeholder: 'https://x.com/username', icon: 'twitter' },
  tiktok: { label: 'TikTok', placeholder: 'https://tiktok.com/@username', icon: 'tiktok' },
  youtube: { label: 'YouTube', placeholder: 'https://youtube.com/@channel', icon: 'youtube' },
  github: { label: 'GitHub', placeholder: 'https://github.com/username', icon: 'github' },
  email: { label: 'Email', placeholder: 'mailto:user@example.com', icon: 'email' },
  phone: { label: 'Phone', placeholder: 'tel:+66123456789', icon: 'phone' },
  sms: { label: 'SMS', placeholder: 'sms:+66123456789?body=Hello', icon: 'sms' },
  whatsapp: { label: 'WhatsApp', placeholder: 'https://wa.me/66123456789', icon: 'whatsapp' },
  telegram: { label: 'Telegram', placeholder: 'https://t.me/username', icon: 'telegram' },
} as const

export type SocialPlatform = keyof typeof SOCIAL_PLATFORMS
