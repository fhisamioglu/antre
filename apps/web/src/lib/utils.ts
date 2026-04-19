import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDistanceToNow(date: Date): string {
  const now = new Date()
  const diffInMs = now.getTime() - date.getTime()
  const diffInSecs = Math.floor(diffInMs / 1000)
  const diffInMins = Math.floor(diffInSecs / 60)
  const diffInHours = Math.floor(diffInMins / 60)
  const diffInDays = Math.floor(diffInHours / 24)

  if (diffInSecs < 60) {
    return 'şimdi'
  } else if (diffInMins < 60) {
    return `${diffInMins} dakika önce`
  } else if (diffInHours < 24) {
    return `${diffInHours} saat önce`
  } else if (diffInDays === 1) {
    return 'dün'
  } else if (diffInDays < 30) {
    return `${diffInDays} gün önce`
  } else {
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
  }
}
