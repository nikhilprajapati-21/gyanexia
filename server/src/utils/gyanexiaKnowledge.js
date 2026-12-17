const permanentKnowledge = `
OFFICIAL GYANEXIA KNOWLEDGE
- Organisation: Gyanexia (https://www.gyanexia.in), an educational initiative for school students.
- Founder: Nikhil Prajapati, an IIT Kanpur student and Founder of Gyanexia.
- Mission: make quality education and meaningful opportunities more accessible; identify young talent, encourage curiosity, build confidence and give students a fair chance to grow.
- Official contact: gyanexia@gmail.com and +91 8840284749.
- Verified public channels: WhatsApp https://wa.me/918840284749 and Instagram https://www.instagram.com/gyanexia_edu/.

GYANEXIA TALENT HUNT 2026 — VERIFIED STATUS
- The examination was successfully conducted on 13 December 2026.
- Registrations are closed and the examination is complete.
- Result Celebration is scheduled for Sunday, 20 December 2026.
- Do not state a ceremony time, venue, rank, prize, winner, or online-result publication time unless it is present in the dynamic competition data below.
- Admit card downloads are no longer required for this completed examination.
- Examination pattern: 40 questions, 100 marks, 60 minutes; each correct answer carried 2.5 marks.
`;

export const buildGyanexiaKnowledge = (competitions) => {
  const publicCompetitions = competitions.map((competition) => ({
    name: competition.name,
    tagline: competition.tagline,
    description: competition.description,
    eligibleClasses: competition.eligibleClasses,
    mode: competition.mode,
    examDate: competition.examDate,
    subjectsAndTopics: competition.subjectsAndTopics,
    registrationOpen: competition.registrationOpen,
    status: competition.status,
    resultsPublished: competition.resultsPublished,
  }));

  return `${permanentKnowledge}\nDYNAMIC PUBLIC COMPETITION INFORMATION (source of truth):\n${JSON.stringify(publicCompetitions)}`;
};
