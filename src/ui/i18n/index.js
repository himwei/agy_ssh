import en from './en.json'
import zh from './zh.json'

export const LOCALES = {
  zh: { code: 'zh', label: '中文', messages: zh },
  en: { code: 'en', label: 'EN', messages: en },
}

export function detectLocale(hostLocale = '') {
  const raw = String(hostLocale || (typeof navigator !== 'undefined' ? navigator.language : '') || '').toLowerCase()
  if (raw.startsWith('zh')) return 'zh'
  return 'en'
}

export function createTranslator(locale = 'en') {
  const dict = LOCALES[locale]?.messages || LOCALES.en.messages
  const fallback = LOCALES.en.messages

  function lookup(obj, path) {
    return path.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj)
  }

  return function t(key, params = {}) {
    const raw = lookup(dict, key) ?? lookup(fallback, key) ?? key
    return String(raw).replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`))
  }
}
