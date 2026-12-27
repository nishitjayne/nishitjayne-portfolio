/** What each stop says, and where its door leads. The page shows the words, the set uses the label and the door. */
export type Stop = { id: string; title: string; line: string; button: string; href: string; /** beside the mouse */ label: string; /** the colour one walks into */ wall?: string }

export const MAIL = 'mail:'

export const stops: Stop[] = [
  { id: 'mezvo', title: 'Bags sold where there is no signal.', line: 'Mezvo Scan keeps every sale on the phone and catches up later.', button: 'Step inside', href: '/work/mezvo', label: 'Mezvo Scan', wall: '#f0a08a' },
  { id: 'spacegrow', title: 'A website with its own solar system.', line: 'SpaceGrow Media wanted to be remembered. The planets sit where they really are today.', button: 'Step inside', href: '/work/spacegrow', label: 'SpaceGrow Media', wall: '#8d88dd' },
  { id: 'dispatch-desk', title: 'No yes, no dispatch.', line: 'Dispatch Desk checks with SAP, asks the right people, and reminds them when they forget.', button: 'Step inside', href: '/work/dispatch-desk', label: 'Dispatch Desk', wall: '#7fc9c6' },
  { id: 'websites', title: 'Six websites on a merry-go-round.', line: 'Each one comes round to face you, and scrolls as you scroll.', button: 'Take a ride', href: '/websites', label: 'Website Mall' },
  { id: 'market', title: 'Small ideas, six stalls.', line: 'From an ID card that keeps secrets to a webcam that takes the register.', button: 'Look around', href: '/mall', label: 'Stall Market' },
  { id: 'house', title: 'And this is my place.', line: 'Two screens, one football, and how I like to work.', button: 'Come in', href: '/about', label: 'My house' },
  { id: 'start', title: 'This plot is free.', line: 'Write your shop on the board, and tell me what it should do.', button: 'Email me', href: MAIL, label: 'Email me' },
]
