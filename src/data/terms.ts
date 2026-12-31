// One-line explanations for people new to cricket. The key is the phrase as it appears in the text.
// Show one with <Term word="net run rate" /> or let <Explained text="..." term="net run rate" /> find it in a sentence.
export const terms: Record<string, { title: string; note: string }> = {
  overs: { title: 'Over', note: 'Six balls in a row from one bowler. Ten overs is 60 balls.' },
  'inner circle': { title: 'Inner circle', note: 'The ring marked around the middle of the field. Fewer fielders outside it means more room to hit boundaries.' },
  innings: { title: 'Innings', note: 'One team’s turn to bat. Each team gets one.' },
  'Super Over': { title: 'Super Over', note: 'One extra over for each team. Whoever scores more runs in it wins.' },
  'net run rate': { title: 'Net run rate', note: 'The runs a team scores per over, minus the runs it gives away per over, across all its league matches.' },
  NRR: { title: 'Net run rate', note: 'The runs a team scores per over, minus the runs it gives away per over, across all its league matches.' },
  'no result': { title: 'No result', note: 'A match that couldn’t be finished, usually because of rain.' },
  NR: { title: 'No result', note: 'A match that couldn’t be finished, usually because of rain.' },
};
