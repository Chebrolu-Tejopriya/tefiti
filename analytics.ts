/// <reference types="vite/client" />
import { inject } from '@vercel/analytics'

// Skip the local dev server and the standalone HTML export.
if (import.meta.env.PROD && location.protocol === 'https:') inject()
