export const HTTP_PORT = 3000
export const HTTP_PORT_CANDIDATES = [3000, 8080]
export const RTC_MIN_PORT = 40000
export const RTC_MAX_PORT = 41000

export const RENDERER_DIST = process.env.RENDERER_DIST || ''
export const APP_ROOT = process.env.APP_ROOT || ''
export const IS_PACKAGED = process.env.IS_PACKAGED === 'true'
export const RESOURCES_PATH = process.env.RESOURCES_PATH || ''
export const UPLOADS_DIR = process.env.UPLOADS_DIR || ''