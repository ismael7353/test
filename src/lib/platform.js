import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'

const isNative = Capacitor.isNativePlatform()
const publicAppUrl = import.meta.env.VITE_APP_URL || 'https://test-lemon-ten-98.vercel.app'

export function appUrl(path) {
  const baseUrl = isNative ? publicAppUrl : window.location.origin
  return new URL(path, baseUrl).href
}

export async function shareUrl(title, url) {
  if (isNative) {
    await Share.share({ title, text: title, url, dialogTitle: 'Partager avec' })
    return true
  }
  if (!navigator.share) return false
  await navigator.share({ title, url })
  return true
}

export function openExternalUrl(url) {
  return isNative ? Browser.open({ url }) : Promise.resolve(window.location.assign(url))
}
