// MADE-UP DATA ONLY. No real learners, employers or staff.
// Phase 0 prototype: nothing here is read from or written to ITOMIC or Outlook.

const SAMPLE = {
  sta: { name: "Sample STA", region: "Wellington region (sample)" },

  // Events for "today". Times are local. source: "outlook" or "itomic".
  events: [
    { id: "e1", source: "outlook", start: "08:30", end: "09:00", title: "Team check-in (Teams)", location: "Online" },
    { id: "e2", source: "itomic", start: "09:30", end: "10:15", type: "TSV", learnerId: "L1", location: "Studio Sample, 12 Example St, Petone", travelMins: 15 },
    { id: "e3", source: "itomic", start: "11:00", end: "11:45", type: "TSV", learnerId: "L2", location: "Fade Lab (sample), 4 Demo Rd, Lower Hutt", travelMins: 10 },
    { id: "e4", source: "outlook", start: "12:30", end: "13:00", title: "Lunch / travel", location: "" },
    { id: "e5", source: "itomic", start: "13:30", end: "14:15", type: "TSV", learnerId: "L3", location: "Glow Rooms (sample), 88 Test Ave, Porirua", travelMins: 20 },
    { id: "e6", source: "outlook", start: "15:00", end: "15:30", title: "Employer call: prospective salon (lead)", location: "Phone" }
  ],

  learners: {
    L1: {
      id: "L1", name: "Jamie Example", programme: "Hairdressing Level 4 (sample)",
      employer: "Studio Sample", employerContact: "Pat Owner (sample)",
      started: "Mar 2026", unitsDone: 14, unitsTotal: 24,
      unitsDue: ["Unit 21: Colour correction (sample)", "Unit 22: Advanced cutting (sample)"],
      lastVisit: { date: "16 Oct 2026", notes: "Good progress on colour. Planned assessment for Unit 21 next visit. Employer happy with attendance." },
      concerns: []
    },
    L2: {
      id: "L2", name: "Riley Sample", programme: "Barbering Level 3 (sample)",
      employer: "Fade Lab (sample)", employerContact: "Chris Manager (sample)",
      started: "Jul 2026", unitsDone: 5, unitsTotal: 18,
      unitsDue: ["Unit 6: Clipper fades (sample)", "Unit 7: Beard design (sample)"],
      lastVisit: { date: "22 Oct 2026", notes: "Behind plan by about two units. Agreed weekly practice model on Tuesdays." },
      concerns: ["Progress behind plan (from last visit)"]
    },
    L3: {
      id: "L3", name: "Alex Demo", programme: "Beauty Therapy Level 4 (sample)",
      employer: "Glow Rooms (sample)", employerContact: "Sam Director (sample)",
      started: "Feb 2026", unitsDone: 19, unitsTotal: 22,
      unitsDue: ["Unit 20: Skin analysis (sample)"],
      lastVisit: { date: "1 Nov 2026", notes: "Close to completion. Discussed final assessments and graduation timing." },
      concerns: []
    }
  },

  // Canned transcripts, used when live speech-to-text is unavailable or for a quick demo.
  sampleTranscripts: {
    TSV: "Kia ora, thanks for having me. So since last visit you've finished Unit 6, the clipper fades, and the assessment went well. Unit 7 beard design is next and you've started practising on Tuesdays. Honestly I've been a bit stressed lately and I'm tired, the shop cut my hours so I'm working a second job at night. The manager said they're happy with my work but there isn't always someone to supervise me on Saturdays. We agreed you'll do two beard designs a week and I'll come back in four weeks. Your employer will get a copy of this report from ITOMIC.",
    LEAD: "Called into Shine Salon (sample) on Main Street. Spoke to the owner, Taylor Sample, phone 021 000 0000. They have two juniors starting in February and are interested in apprenticeships. They want information on costs and the hairdressing programme. Follow up next week with a brochure and book a meeting."
  }
};
