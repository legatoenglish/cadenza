/* Short ways to write the C1 grammar units (13 to 15). Each helper returns plain data in the same shape
   as the lessons in course.js, so the lesson player and the tests need no special case. */

/* teaching blocks: a heading, a paragraph, an example, a common mistake and a closing tip */
export const h = (t) => ({ k: 'h', t });
export const p = (t) => ({ k: 'p', t });
export const ex = (t, n) => (n ? { k: 'ex', t, n } : { k: 'ex', t });
export const no = (wrong, right, why) => ({ k: 'no', wrong, right, why });
export const tip = (t) => ({ k: 'tip', t });

/* drill items. The right option of a choice is written first; the lesson player shuffles the options. */
export const mc = (q, right, wrong, why) => ({ t: 'mc', q, o: [right].concat(wrong), a: 0, why });
export const fill = (q, answers, why, hint) => {
  const a = [].concat(answers);
  return { t: 'fill', q, a, why, hint: hint || a[0].charAt(0) + '..' };
};
export const order = (a, why) => ({ t: 'order', a, w: a.split(' '), why });

export const lesson = (id, title, teach, drill) => ({ id, type: 'grammar', title, mins: 8, teach, drill });
export const unit = (n, title, blurb, lessons) => ({
  n, title, blurb, level: 'C1',
  lessons: lessons.concat([{ id: 'u' + n + '-check', type: 'check', title: 'Unit checkpoint', mins: 6 }]),
});
