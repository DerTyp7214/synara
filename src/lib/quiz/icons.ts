import type { Component } from 'svelte'
import Clock from '@lucide/svelte/icons/clock'
import CloudOff from '@lucide/svelte/icons/cloud-off'
import Link2Off from '@lucide/svelte/icons/link-2-off'
import Send from '@lucide/svelte/icons/send'
import ServerOff from '@lucide/svelte/icons/server-off'
import ShieldAlert from '@lucide/svelte/icons/shield-alert'
import TriangleAlert from '@lucide/svelte/icons/triangle-alert'
import Users from '@lucide/svelte/icons/users'
import Zap from '@lucide/svelte/icons/zap'
import type { QuizErrorKind } from './api'

export const ERROR_ICONS: Record<QuizErrorKind, Component<{ class?: string }>> = {
  expired: Clock,
  offline: CloudOff,
  unsupported: ServerOff,
  badLink: Link2Off,
  insecure: ShieldAlert,
  full: Users,
  tooFast: Zap,
  session: Send,
  failed: TriangleAlert,
}
