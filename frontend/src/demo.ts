import type { Credentials } from './types'

/**
 * Public demo deployments set these at build time so visitors land straight on the dashboard
 * instead of a login form. Local runs leave them unset and keep the normal sign-in flow.
 */
const username = import.meta.env.VITE_DEMO_USERNAME as string | undefined
const password = import.meta.env.VITE_DEMO_PASSWORD as string | undefined

export const demoCredentials: Credentials | null =
  username && password ? { username, password } : null
