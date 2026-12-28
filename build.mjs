// Run by GitHub Actions: reads your whole Hevy log and writes workouts.json.
// Your API key comes from the HEVY_API_KEY repository secret, never from this file.
import { writeFileSync } from 'node:fs';

const key = process.env.HEVY_API_KEY;
if (!key) throw new Error('HEVY_API_KEY secret is missing');

// YYYY-MM-DD in UK time
const day = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date(iso));

// Deliberately leaves out notes, descriptions, media, IDs and clock times.
function tidy(w) {
  return {
    title: w.title,
    date: day(w.start_time),
    minutes: Math.round((new Date(w.end_time) - new Date(w.start_time)) / 60000),
    exercises: w.exercises.map((e) => ({
      title: e.title,
      sets: e.sets.map((s) => ({
        type: s.type,
        kg: s.weight_kg,
        reps: s.reps,
        metres: s.distance_meters,
        seconds: s.duration_seconds,
      })),
    })),
  };
}

const workouts = [];
let pages = 1;
for (let page = 1; page <= pages; page++) {
  const res = await fetch('https://api.hevyapp.com/v1/workouts?page=' + page + '&pageSize=10', {
    headers: { 'api-key': key },
  });
  if (!res.ok) throw new Error('Hevy returned ' + res.status);
  const data = await res.json();
  pages = data.page_count;
  workouts.push(...data.workouts.map(tidy));
}

workouts.sort((a, b) => b.date.localeCompare(a.date));
writeFileSync('workouts.json', JSON.stringify(workouts));
console.log('Saved ' + workouts.length + ' workouts');
