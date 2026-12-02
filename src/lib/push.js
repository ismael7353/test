import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { ok } from '../api/ok'
import { supabase } from './supabase'

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY
const NATIVE_TOKEN_KEY = 'vendeo.native-push-token'
const NATIVE_ENABLED_KEY = 'vendeo.native-push-enabled'

function nativePushAvailable() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('PushNotifications')
}

function toBytes(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
}

export function pushSupported() {
  if (Capacitor.isNativePlatform()) return nativePushAvailable()
  return Boolean(KEY) && window.isSecureContext && 'serviceWorker' in navigator &&
    'PushManager' in window && 'Notification' in window
}

export async function getPushState(userId) {
  if (!pushSupported()) return { supported: false, permission: 'unsupported', subscribed: false }
  if (nativePushAvailable()) {
    const { receive } = await PushNotifications.checkPermissions()
    const token = localStorage.getItem(NATIVE_TOKEN_KEY)
    const subscriptions = token && userId
      ? ok(await supabase.from('native_push_tokens').select('token').eq('token', token).eq('user_id', userId))
      : []
    return { supported: true, permission: receive, subscribed: subscriptions.length > 0 }
  }
  const permission = Notification.permission
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription()
  return { supported: true, permission, subscribed: Boolean(subscription) }
}

function getNativeRegistrationToken() {
  let resolveToken
  let rejectToken
  let timeout
  const tokenPromise = new Promise((resolve, reject) => {
    resolveToken = resolve
    rejectToken = reject
  })

  return (async () => {
    const listeners = []
    try {
      listeners.push(await PushNotifications.addListener('registration', ({ value }) => resolveToken(value)))
      listeners.push(await PushNotifications.addListener('registrationError', ({ error }) => {
        rejectToken(new Error(error || 'Impossible d’obtenir le jeton FCM de cet appareil.'))
      }))
      timeout = setTimeout(() => rejectToken(new Error('Délai dépassé lors de l’inscription aux notifications Android.')), 20000)
      await PushNotifications.register()
      const token = await tokenPromise
      if (!token) throw new Error('Firebase a renvoyé un jeton de notification vide.')
      return token
    } finally {
      clearTimeout(timeout)
      await Promise.all(listeners.map((listener) => listener.remove()))
    }
  })()
}

export async function saveNativePushToken(token, userId) {
  if (!nativePushAvailable() || localStorage.getItem(NATIVE_ENABLED_KEY) !== '1') return false
  let resolvedUserId = userId
  if (!resolvedUserId) {
    const { data, error } = await supabase.auth.getUser()
    if (error) throw error
    resolvedUserId = data.user?.id
  }
  if (!resolvedUserId) return false
  ok(await supabase.rpc('register_native_push_token', {
    p_token: token,
    p_user_agent: navigator.userAgent.slice(0, 500),
  }))
  localStorage.setItem(NATIVE_TOKEN_KEY, token)
  return true
}

export async function refreshNativePushRegistration() {
  if (!nativePushAvailable() || localStorage.getItem(NATIVE_ENABLED_KEY) !== '1') return
  const { receive } = await PushNotifications.checkPermissions()
  if (receive === 'granted') await PushNotifications.register()
}

export async function disableNativePush(userId) {
  const token = localStorage.getItem(NATIVE_TOKEN_KEY)
  if (token && userId) {
    ok(await supabase.from('native_push_tokens').delete().eq('token', token).eq('user_id', userId))
  }
  if (nativePushAvailable()) await PushNotifications.unregister()
  localStorage.removeItem(NATIVE_TOKEN_KEY)
  localStorage.removeItem(NATIVE_ENABLED_KEY)
}

export async function enablePush(userId) {
  if (!userId) throw new Error('Connectez-vous pour activer les notifications.')
  if (!pushSupported()) throw new Error('Les notifications ne sont pas disponibles. Vérifiez le HTTPS et la configuration VAPID.')
  if (nativePushAvailable()) {
    const current = await PushNotifications.checkPermissions()
    const { receive } = current.receive === 'granted'
      ? current
      : await PushNotifications.requestPermissions()
    if (receive !== 'granted') throw new Error('Autorisation des notifications Android non accordée.')
    localStorage.setItem(NATIVE_ENABLED_KEY, '1')
    try {
      await saveNativePushToken(await getNativeRegistrationToken(), userId)
    } catch (error) {
      localStorage.removeItem(NATIVE_ENABLED_KEY)
      throw error
    }
    return true
  }
  if (Notification.permission === 'denied') throw new Error('Les notifications sont bloquées. Autorisez-les dans les paramètres du navigateur Android.')
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Autorisation des notifications non accordée.')

  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription() ||
    await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(KEY) })
  const json = subscription.toJSON()
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('Impossible de récupérer les informations de cet appareil.')
  }
  ok(await supabase.from('push_subscriptions').upsert({
    endpoint: json.endpoint,
    user_id: userId,
    p256dh: json.keys.p256dh,
    auth: json.keys.auth,
    user_agent: navigator.userAgent.slice(0, 500),
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' }))
  return true
}

export async function disablePush(userId) {
  if (nativePushAvailable()) {
    await disableNativePush(userId)
    return
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription()
  if (!subscription) return
  const endpoint = subscription.endpoint
  if (userId) ok(await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', userId))
  await subscription.unsubscribe()
}
