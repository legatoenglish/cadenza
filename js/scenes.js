/* Scripted work conversations for the Speak tab.
   Each scene has three turns. Turn 1 is the scene's opening line (COURSE.scenes[].open, or EXTRA_SCENES[].open);
   turns 2 and 3 carry what the other person says next. For every turn: the learner's task, a model answer, and
   phrases to borrow. No AI is involved: the learner records an answer, reads the model, and compares. */

/* Scenes that have no speaking lesson of their own in the course data. */
export const EXTRA_SCENES = [
  { id: 'delay', name: 'Client call about a late delivery',
    ai: 'a client whose order is three days late. You are firm but polite, and you want a new date and a plan.',
    open: 'I was told it would arrive on Monday. It is Thursday. What is going on?' },
  { id: 'headcount', name: 'Asking for two more agents',
    ai: 'an operations manager who cares about cost and asks for numbers before agreeing to anything.',
    open: 'You asked for time on my calendar. What is this about?' },
  { id: 'interview', name: 'Interview for a team manager role',
    ai: 'a hiring manager at a customer-service company. You ask one question at a time and follow up on vague answers.',
    open: 'Thanks for joining. To start, tell me about yourself and the team you lead now.' }
];

export const SCRIPTS = {
  meeting: {
    setup: 'You chair the team meeting. Sam, a colleague, has just arrived.',
    turns: [
      { ask: 'Open the meeting: welcome people, say how long it will take and what the goal is.',
        model: "Morning, Sam. Let's give it one more minute, then we'll start. We have thirty minutes today, and the goal is to agree on next week's schedule and make sure everyone knows the quality targets.",
        useful: ["Let's give it one more minute.", 'The goal is to…', 'We have thirty minutes today.'] },
      { they: 'Sounds good. Could we also add the new escalation process to the agenda?',
        ask: 'Say yes to the topic, and tell them where it fits.',
        model: "Good idea. Let's add it at the end. If we run short on time, I'll send a summary after the meeting so nobody misses it.",
        useful: ["Good idea. Let's add it at the end.", 'If we run short on time…', "I'll send a summary after the meeting."] },
      { they: 'Thirty minutes seems tight for all of that. Can we make it forty-five?',
        ask: 'Answer the pushback: keep the plan or change it, and give a reason.',
        model: "I understand, but some people have calls at the half hour. Let's try to keep it to thirty, and if we need more time, I'll set up a short follow-up tomorrow.",
        useful: ['I understand, but…', "Let's try to keep it to thirty.", "I'll set up a short follow-up."] }
    ]
  },

  incident: {
    setup: 'Something has gone wrong, and your manager needs a calm, clear report.',
    turns: [
      { ask: 'Say what happened in one or two sentences, and how big the problem is.',
        model: 'We have a problem with the billing line. Since about nine this morning, customers have been getting an error when they try to pay, and the queue has doubled.',
        useful: ['We have a problem with…', 'Since about nine this morning…', 'The queue has doubled.'] },
      { they: 'Do we know what caused it?',
        ask: "Say what you know and what you don't know yet.",
        model: "Not for sure. IT thinks it's related to last night's update, but they haven't confirmed it yet. I'll know more by noon.",
        useful: ['Not for sure.', "IT thinks it's related to…", "I'll know more by noon."] },
      { they: 'What are you doing in the meantime?',
        ask: 'Explain the workaround and what you will do next.',
        model: "For now, agents are taking payments by phone with the manual form, so customers can still finish their orders. I'll update you at noon, and I'll send the team a short message about what to tell customers.",
        useful: ['For now, agents are…', "I'll update you at noon.", 'so customers can still…'] }
    ]
  },

  delay: {
    setup: "A client's order is three days late, and they are not happy.",
    turns: [
      { ask: 'Apologize once, take responsibility, and say what you will check.',
        model: "I'm very sorry about the delay. You're right to be frustrated. Let me check your order right now so I can tell you exactly where it is.",
        useful: ["I'm very sorry about the delay.", "You're right to be frustrated.", 'Let me check your order right now.'] },
      { they: 'I need a new date, not an apology. When will it arrive?',
        ask: 'Give a clear new date and say briefly why it was late.',
        model: 'Understood. It left the warehouse this morning, and the carrier shows delivery by Saturday at the latest. The delay was caused by a problem at the sorting center.',
        useful: ['by Saturday at the latest', 'The delay was caused by…', 'the carrier shows…'] },
      { they: "And what happens if it isn't here on Saturday?",
        ask: 'Offer a concrete plan and a way to follow up.',
        model: "If it hasn't arrived by Saturday, call me and I'll send a replacement with express shipping at no cost. I'll also email you the tracking number today and check on it again tomorrow morning.",
        useful: ["If it hasn't arrived by Saturday…", 'at no cost', 'check on it again tomorrow morning.'] }
    ]
  },

  coach: {
    setup: "An agent's quality score dropped by six points. You meet them one to one.",
    turns: [
      { ask: "Start kindly: say why you asked to meet, and that it isn't a punishment.",
        model: "Yes, thanks for coming in. I wanted to talk about your quality scores. They've dropped about six points this month, and I'd like to understand what's changed. You're a strong agent, so I'm sure there's a reason.",
        useful: ['I wanted to talk about…', "I'd like to understand what's changed.", "I'm sure there's a reason."] },
      { they: "Honestly, I don't see what the problem is. I'm following the script.",
        ask: 'Stay calm, give one concrete example from a call, and ask what they think.',
        model: 'I hear you. Let me give you an example. On Tuesday, a customer asked twice for a refund date, and the call ended without an answer. What do you think happened there?',
        useful: ['I hear you.', 'Let me give you an example.', 'What do you think happened there?'] },
      { they: 'I guess I was rushing because the queue was so long.',
        ask: 'Agree on one action and set a follow-up date.',
        model: "That makes sense. Let's try one change: before you end each call, confirm the next step with the customer. I'll listen to two of your calls next week, and we'll meet on Friday to see how it's going.",
        useful: ['That makes sense.', "Let's try one change:", "we'll meet on Friday to see how it's going"] }
    ]
  },

  numbers: {
    setup: "You present this week's results to your manager.",
    turns: [
      { ask: 'Give the headline: the most important number and which way it moved.',
        model: 'The big one is average handle time. It went down from eight minutes to seven and a half, and our service level stayed at eighty-five percent.',
        useful: ['The big one is…', 'went down from… to…', 'stayed at…'] },
      { they: 'What drove the drop in handle time?',
        ask: 'Give the main reason and one piece of evidence.',
        model: 'Mostly the new knowledge-base search. Agents find answers faster now. I also saw fewer transfers: they dropped by about a third.',
        useful: ['Mostly the…', 'I also saw…', 'dropped by about a third'] },
      { they: "I'm not sure about the quality number. Isn't ninety-one a bit high for this team?",
        ask: 'Answer a challenge: say how it was measured and what the risk is.',
        model: "Fair question. It's based on forty reviewed calls, so it's a small sample. I'd call it good news, but I'd want another week of data before we say it's a trend.",
        useful: ['Fair question.', "It's based on…", "before we say it's a trend"] }
    ]
  },

  persuade: {
    setup: 'You want to change the schedule and need your manager to agree.',
    turns: [
      { ask: 'State the change you propose and the problem it solves.',
        model: "Yes. I'd like to propose splitting the evening shift into two shorter ones. Right now, agents are tired by the last hour, and that's when most of our mistakes happen.",
        useful: ["I'd like to propose…", 'agents are tired by the last hour', "that's when most of our mistakes happen"] },
      { they: "I see the logic, but won't two shifts make it harder to cover breaks?",
        ask: 'Answer the objection with a specific solution.',
        model: "That's a fair concern. But with overlapping start times, we'd actually have more people on the floor at peak hours. I worked out a draft schedule that covers every break.",
        useful: ["That's a fair concern.", "we'd actually have…", 'I worked out a draft schedule.'] },
      { they: 'Do you have any evidence that this works?',
        ask: 'Offer evidence and say what you need from them.',
        model: "Another site tried it last year and cut errors by twenty percent. I'd like to run a four-week pilot with one team. What I need from you is approval for the pilot and permission to change two schedules.",
        useful: ['cut errors by twenty percent', "I'd like to run a four-week pilot.", 'What I need from you is…'] }
    ]
  },

  handover: {
    setup: 'You are going away for two weeks, and a colleague is taking over.',
    turns: [
      { ask: 'Start with the priorities: the two or three most important things.',
        model: "Mainly three things. First, the weekly report is due every Monday at ten. Second, you'll approve the schedule changes. Third, keep an eye on the escalation queue.",
        useful: ['Mainly three things.', 'First… Second… Third…', 'is due every Monday at ten'] },
      { they: 'Where do I find everything?',
        ask: 'Say where the files are and how they get access.',
        model: "Everything's in the shared folder called Team Lead. I've left a checklist in it, and I'll send you the access link today. The report template is in the same folder.",
        useful: ["Everything's in…", "I've left a checklist.", "I'll send you the access link today."] },
      { they: "What if something goes wrong and I can't reach you?",
        ask: 'Say who to call and what counts as urgent.',
        model: "If it's urgent, like a system outage, call Maria in operations. For anything else, send me an email and I'll answer when I can. Please don't wait on anything that affects customers.",
        useful: ["If it's urgent…", 'For anything else…', "Please don't wait on…"] }
    ]
  },

  change: {
    setup: 'A schedule change is coming, and an agent has already heard about it.',
    turns: [
      { ask: "Confirm the news clearly, and say what isn't decided yet.",
        model: "Yes, it's true. Starting next month, we're moving to a new shift pattern. The details aren't final yet, but I wanted you to hear it from me first.",
        useful: ["Yes, it's true.", "The details aren't final yet.", 'I wanted you to hear it from me first.'] },
      { they: "Why are they doing this? My whole week will change.",
        ask: 'Explain the reason, and show you understand how it affects them.',
        model: "I understand that this affects you personally. The reason is that we get most of our calls in the evening, and we don't have enough people then. I know it's not easy.",
        useful: ['I understand that this affects you.', 'The reason is that…', "I know it's not easy."] },
      { they: 'When is the final decision?',
        ask: 'Give a date, and say how they can give their input.',
        model: "The final decision is on the fifteenth. Until then, I'm collecting feedback from everyone, so please send me your concerns by Friday, and I'll take them to management.",
        useful: ['The final decision is on…', 'please send me your concerns by…', "I'll take them to management."] }
    ]
  },

  present: {
    setup: 'A busy director gives you one minute.',
    turns: [
      { ask: 'Give the main point first, in one sentence.',
        model: "The main point: our complaint rate fell by a third this month. It's the result of the new training, and I'd like to extend it to the whole department.",
        useful: ['The main point:', "It's the result of…", "I'd like to extend it to…"] },
      { they: 'What does that cost?',
        ask: 'Give the cost, short and clear.',
        model: 'About four thousand dollars for materials, and two hours of agent time per week for six weeks. No new headcount.',
        useful: ['About four thousand dollars for…', 'per week for six weeks', 'No new headcount.'] },
      { they: 'So what do you need from me?',
        ask: 'Ask for a clear decision, with a date.',
        model: "A yes by Friday, so we can start in the first week of next month. If you approve, I'll send you a one-page plan today.",
        useful: ['A yes by Friday, so we can…', "If you approve, I'll…", 'a one-page plan'] }
    ]
  },

  decline: {
    setup: "A colleague asks you to cover a shift on Saturday, and you can't.",
    turns: [
      { ask: 'Say no politely: apologize and give a short reason.',
        model: "I'm sorry, I can't this Saturday. I already have plans with my family, and I can't change them.",
        useful: ["I'm sorry, I can't…", 'I already have plans.', "I can't change them."] },
      { they: "Seriously? I've covered for you before.",
        ask: 'Acknowledge their feeling, and stay firm.',
        model: "You're right, and I appreciate it. I understand you're frustrated. It's really not possible this time, but I'd like to help you find another way.",
        useful: ["You're right, and I appreciate it.", "I understand you're frustrated.", "I'd like to help you find another way."] },
      { they: 'Okay… do you have any ideas, then?',
        ask: 'Offer an alternative you can really do.',
        model: "I can ask in the team chat if anyone is free, and I can cover your shift next Tuesday if that helps. Would that work?",
        useful: ['I can ask in the team chat.', 'I can cover your shift next Tuesday.', 'Would that work?'] }
    ]
  },

  smalltalk: {
    setup: 'You meet a client in person for the first time.',
    turns: [
      { ask: 'Greet them warmly and ask about their trip.',
        model: "Nice to meet you too! Welcome. How was your trip? I hope the flight wasn't too long.",
        useful: ['Nice to meet you too!', 'How was your trip?', "I hope the flight wasn't too long."] },
      { they: 'It was fine, a bit tiring. This is my first time in your city. Any tips?',
        ask: 'Give one or two friendly tips.',
        model: 'You should definitely try the old market downtown for lunch. And if you have an evening free, the river walk is lovely at sunset.',
        useful: ['You should definitely try…', 'if you have an evening free', 'is lovely at sunset'] },
      { they: "Thanks, I'll do that. Shall we get started?",
        ask: 'Move smoothly from small talk to business.',
        model: "Sure, let's get started. We have about an hour. I'd like to start with where things stand on your account, and then hear what you'd like to see next.",
        useful: ["Sure, let's get started.", "I'd like to start with…", "hear what you'd like to see next"] }
    ]
  },

  followup: {
    setup: 'You call a customer to follow up an email you sent.',
    turns: [
      { ask: "Say who you are, why you're calling, and which email you mean.",
        model: "Hello, this is Alex from the customer service team. I'm calling about the email we sent you yesterday about your account. Do you have a minute?",
        useful: ['This is… from…', "I'm calling about the email we sent…", 'Do you have a minute?'] },
      { they: 'Oh, yes, I saw it. Which document do you need from me?',
        ask: 'Say exactly what is needed, and by when.',
        model: "We need a copy of your ID, either the photo page of your passport or your driver's license. You can reply to the email with a photo. We need it by Friday.",
        useful: ['We need a copy of…', 'You can reply to the email with…', 'We need it by Friday.'] },
      { they: 'How long does it take, and will I get a confirmation?',
        ask: 'Give the timing and the next step, then close the call.',
        model: "Once we get it, it takes about two business days. You'll get a confirmation email as soon as it's done. Is there anything else I can help you with?",
        useful: ['it takes about two business days', "as soon as it's done", 'Is there anything else I can help you with?'] }
    ]
  },

  headcount: {
    setup: 'You ask an operations manager for two more agents.',
    turns: [
      { ask: 'Say what you want in one sentence, then give your main reason.',
        model: "I'd like to ask for two more agents on the evening shift. Our wait times have gone up by forty percent since March, and our service level has dropped below target.",
        useful: ["I'd like to ask for…", 'have gone up by forty percent', 'has dropped below target'] },
      { they: "That's a big ask. What would it cost, and what do we get for it?",
        ask: 'Give the cost and the benefit, with numbers.',
        model: "Two agents would cost about ten thousand dollars a month. In return, we'd bring wait times back under two minutes, and we'd stop losing around thirty calls a day to hang-ups.",
        useful: ['would cost about…', "In return, we'd…", "we'd stop losing…"] },
      { they: 'What if I can only approve one for now?',
        ask: 'Show you can compromise, and say how you will measure it.',
        model: "One would help, and I'd take it. Let's try it for six weeks, and I'll report wait times every Friday. If the numbers improve, we can talk about the second one.",
        useful: ["I'd take it.", "Let's try it for six weeks.", 'If the numbers improve, we can…'] }
    ]
  },

  interview: {
    setup: 'You are interviewing for a team manager role.',
    turns: [
      { ask: 'Give a short summary: your role, your team size and one result.',
        model: "Sure. I'm a team leader on a customer-service team of fourteen agents. I've been in the role for two years, and last quarter we improved our quality score from eighty-two to eighty-eight percent.",
        useful: ["I'm a team leader on a… team of…", "I've been in the role for…", 'we improved… from… to…'] },
      { they: 'How did you improve it? Be specific.',
        ask: 'Explain what you did in steps, with one example.',
        model: 'First, I listened to calls with each agent every week. Then I picked one skill to work on at a time. For example, with openings, we practiced a simple greeting, and within a month the scores for that section went up by ten points.',
        useful: ['First, I… Then I…', 'For example, …', 'went up by ten points'] },
      { they: 'Tell me about a time you disagreed with your manager.',
        ask: 'Tell a short story: the situation, what you did and the result.',
        model: 'Last year my manager wanted to cut training time. I disagreed, so I showed him the data: new agents who skipped training made twice as many errors. He listened, and we kept the training and shortened only the slides.',
        useful: ['I disagreed, so I…', 'I showed him the data.', 'He listened, and we…'] }
    ]
  }
};
