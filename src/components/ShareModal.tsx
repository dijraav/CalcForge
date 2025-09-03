'use client'

import React, { useState, useEffect } from 'react'
import { X, Copy, Share2, Download, Link as LinkIcon, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { generateQRCode, copyToClipboard, canUseWebShare, shareViaWebAPI, formatShareText } from '@/lib/sharing'

interface ShareModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  description: string
  shareUrl: string
}

export default function ShareModal({ isOpen, onClose, title, description, shareUrl }: ShareModalProps) {
  const [qrCode, setQrCode] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && shareUrl) {
      generateQRCodeForUrl()
    }
  }, [isOpen, shareUrl])

  const generateQRCodeForUrl = async () => {
    setLoading(true)
    try {
      const qrCodeDataURL = await generateQRCode(shareUrl)
      setQrCode(qrCodeDataURL)
    } catch (error) {
      console.error('Failed to generate QR code:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      await copyToClipboard(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy to clipboard:', error)
    }
  }

  const handleWebShare = async () => {
    if (canUseWebShare()) {
      try {
        await shareViaWebAPI({
          title: `CalcForge - ${title}`,
          text: formatShareText(title, description),
          url: shareUrl
        })
      } catch (error) {
        console.error('Web share failed:', error)
      }
    } else {
      // Fallback to copying link
      handleCopyLink()
    }
  }

  const downloadQRCode = () => {
    if (qrCode) {
      const link = document.createElement('a')
      link.download = `${title}-qr-code.png`
      link.href = qrCode
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      {/* Backdrop with blur effect */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-blue-900/60 via-purple-900/40 to-blue-900/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      {/* Modal content */}
      <Card className="relative w-full max-w-lg bg-white/95 backdrop-blur-xl border-white/20 shadow-2xl shadow-black/25">
        <CardHeader className="pb-4">
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-3 text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <Share2 className="w-5 h-5 text-white" />
              </div>
              Share Calculator
            </CardTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClose}
              className="hover:bg-gray-100 rounded-full w-8 h-8 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <CardDescription className="text-gray-600 text-base leading-relaxed">
            Share your <span className="font-semibold text-blue-600">{title}</span> calculator with friends, colleagues, or save it for later
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          {/* Share URL */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-gray-700">Share Link</label>
            <div className="flex gap-3">
              <Input
                value={shareUrl}
                readOnly
                className="flex-1 h-12 border-2 border-gray-200 rounded-xl bg-gray-50/70 backdrop-blur-sm text-sm"
              />
              <Button 
                variant="outline" 
                onClick={handleCopyLink}
                className="h-12 px-4 border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50/50 rounded-xl font-medium transition-all backdrop-blur-sm"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-green-600 mr-2" />
                    <span className="text-green-600">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </>
                )}
              </Button>
            </div>
            {copied && (
              <p className="text-sm text-green-600 font-medium flex items-center">
                <Check className="w-4 h-4 mr-2" />
                Link copied to clipboard successfully!
              </p>
            )}
          </div>

          {/* QR Code */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-gray-700">QR Code</label>
            <div className="flex flex-col items-center space-y-4">
              {loading ? (
                <div className="w-48 h-48 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center border-2 border-gray-200">
                  <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : qrCode ? (
                <div className="p-4 bg-white rounded-2xl border-2 border-gray-200 shadow-sm">
                  <img
                    src={qrCode}
                    alt="QR Code"
                    className="w-40 h-40 rounded-xl"
                  />
                </div>
              ) : (
                <div className="w-48 h-48 bg-gradient-to-br from-red-50 to-red-100 rounded-2xl flex items-center justify-center border-2 border-red-200">
                  <p className="text-sm text-red-600 font-medium">Failed to generate QR code</p>
                </div>
              )}
              {qrCode && (
                <Button 
                  variant="outline" 
                  onClick={downloadQRCode}
                  className="h-10 px-4 border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50/50 rounded-xl font-medium transition-all"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download QR Code
                </Button>
              )}
            </div>
          </div>

          {/* Share Actions */}
          <div className="flex gap-3 pt-2">
            {canUseWebShare() ? (
              <Button 
                onClick={handleWebShare} 
                className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share Calculator
              </Button>
            ) : (
              <Button 
                onClick={handleCopyLink} 
                className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25"
              >
                <LinkIcon className="w-4 h-4 mr-2" />
                Copy Share Link
              </Button>
            )}
          </div>

          {/* Share Text Preview */}
          <div className="space-y-3 pt-2">
            <label className="text-sm font-semibold text-gray-700">Share Message Preview</label>
            <div className="p-4 bg-gradient-to-r from-gray-50 to-gray-50/50 rounded-xl border border-gray-200/50 text-sm leading-relaxed backdrop-blur-sm">
              {formatShareText(title, description)}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}