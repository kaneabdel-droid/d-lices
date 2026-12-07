'use client'

import { useEffect, useState } from 'react'
import { Share, X } from 'lucide-react'

export default function IosInstallBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const ua = window.navigator.userAgent || ''
    const isIos = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    const dismissed = window.localStorage.getItem('dlices_ios_banner_dismissed') === '1'
    if (isIos && !isStandalone && !dismissed) {
      setVisible(true)
    }
  }, [])

  if (!visible) return null

  return (
    <div className="bg-[#221611] border-b border-[#C07324]/40 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#FAF6F0]">
      <div className="flex items-center gap-2">
        <Share className="w-4 h-4 text-[#F2C382] shrink-0" />
        <span>
          Installer <strong>D-lices</strong> sur iPhone/iPad : appuyez sur <strong>Partager</strong> puis{' '}
          <strong>« Sur l&apos;écran d&apos;accueil »</strong> pour un accès hors-ligne.
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          window.localStorage.setItem('dlices_ios_banner_dismissed', '1')
          setVisible(false)
        }}
        className="text-[#D8C7B8] hover:text-white p-1"
        aria-label="Fermer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

