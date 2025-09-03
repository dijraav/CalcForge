import QRCode from 'qrcode'

export interface ShareData {
  title: string
  url: string
  text?: string
}

export async function generateQRCode(url: string): Promise<string> {
  try {
    const qrCodeDataURL = await QRCode.toDataURL(url, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
    return qrCodeDataURL
  } catch (error) {
    console.error('Error generating QR code:', error)
    throw new Error('Failed to generate QR code')
  }
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text)
}

export function canUseWebShare(): boolean {
  return 'share' in navigator
}

export async function shareViaWebAPI(data: ShareData): Promise<void> {
  if (!canUseWebShare()) {
    throw new Error('Web Share API not supported')
  }
  
  try {
    await navigator.share(data)
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      // User cancelled the share
      return
    }
    throw error
  }
}

export function generateShareableURL(calculatorId: string): string {
  const baseUrl = typeof window !== 'undefined' 
    ? window.location.origin 
    : process.env.NEXT_PUBLIC_BASE_URL || 'https://calcforge.com'
  
  return `${baseUrl}/calculator/${calculatorId}`
}

export function formatShareText(title: string, description: string): string {
  return `Check out this ${title} calculator I found on CalcForge!\n\n${description}\n\nMade with CalcForge - The Everything Calculator Generator`
}