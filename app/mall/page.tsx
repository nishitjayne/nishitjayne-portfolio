import type { Metadata } from 'next'
import { Market } from '@/components/mall/Market'

export const metadata: Metadata = { title: 'Stall market', description: 'Six smaller projects in one round market. Walk from stall to stall.' }

export default function Mall() {
  return <Market />
}
