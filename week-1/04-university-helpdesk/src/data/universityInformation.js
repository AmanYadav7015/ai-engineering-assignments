// Fictional university data for the assignment.
// Kept separate from prompts so changing the data changes the answers
// without touching the model or the system prompt.
export const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." },
];

// Topic names only (no policy text) - safe to mention in the system prompt.
export const availableTopics = universityInformation.map((item) => item.topic);
