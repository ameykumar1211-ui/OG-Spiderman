import { bulletins } from './calls.ts'
// The next chapter is held at the calendar until the indicated morning.
// Each row is an in-world clue, delivered before choosing a volunteer shift.
export const dayNotes: Record<number, string> = {
  7: 'Rina ne mere desk pe ret ka jar rakha hai. Sealed receiver ke andar ret kaise aayi?',
  8: 'Luis bol raha hai M14 pattharon pe chalti lagti hai. Nayi road toh pichhle hafte bani thi.',
  9: 'Dev ki harbour waali photo dekho. Ek footprint mein dono lanes aa gayi!',
  11: 'June ke clinic mein aadha mohalla hai. Pados waali aunty ko ret mein chaabiyon ka dibba mila.',
  12: 'Nina ko chaabiyon ka maalik mil gaya. Keh raha tha uski parchaai usse pehle hil gayi.',
  13: 'Lab window pe kaala fingerprint tha. Paas gaya toh gaayab.',
  14: 'Dev ko monster ki story chhaapni hai. Doosra witness dhoondhne ke liye ek din maanga hai.',
  15: 'Clinic ki power dopahar mein gayi. Rosa ke haath mein emergency battery thandi pad gayi.',
  16: 'Radio test ke waqt kaala daag phir dikha. Speaker ki taraf chala gaya.',
  17: 'Luis ne bus band ki. Engine ke neeche se kuchh nikla aur seedha streetlight ki taraf bhaaga.',
  18: 'Bina awaaz ke test kiya. Kuchh nahi. Rina ne radio plug kiya, switch bhi on nahi tha. Daag hil gaya.',
  19: 'Miles, ye current ke peechhe hai. Grid chaalu hone se pehle West Side pe mil.',
}
export type Plan = { next: number; day: number; due: number; evening: boolean }
export type Shift = 'home' | 'college' | 'theft' | 'volunteer' | 'clinic' | 'night'
export const dayCall = (day: number) => [1, 2, 0][(day + 2) % 3]
export function planner(
  day: number,
  due: number,
  btn: (id: string, text: string, primary?: boolean) => string,
  played = false,
) {
  const signal = dayCall(day)
  return (
    '<article><small>Apartment 14B &nbsp; / &nbsp; Day ' +
    day +
    ' &nbsp; • &nbsp; ' +
    (due - day) +
    ' nights left</small><h2>Peter’s journal</h2><p>' +
    (dayNotes[day] ?? 'The scanner is picking up a pulse. I should check on the neighbors.') +
    '</p><nav>' +
    btn('college', 'M14 to college', true) +
    (played ? '' : btn('night', 'Night shift')) +
    btn('theft', 'Stop a theft') +
    btn('volunteer', bulletins[signal].title) +
    btn('clinic', 'Deliver medicine') +
    btn('resumeStory', 'Explore home') +
    btn('sleepDay', 'Sleep until tomorrow') +
    '</nav></article>'
  )
}
