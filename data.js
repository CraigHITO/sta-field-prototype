// MADE-UP DATA ONLY. No real learners, employers or staff.
// Phase 0 prototype: nothing here is read from or written to ITOMIC or Outlook.

const SAMPLE = {
  sta: { name: "Sample STA", region: "Wellington region (sample)" },

  // Events for "today". Times are local. source: "outlook" or "itomic".
  events: [
    { id: "e1", source: "outlook", start: "08:30", end: "09:00", title: "Team check-in", location: "Microsoft Teams meeting", teamsMeetingId: "000 111 222 333 (sample)" },
    { id: "e2", source: "itomic", start: "09:30", end: "10:15", type: "TSV", learnerId: "L1", location: "Studio Sample, 12 Example St, Petone", travelMins: 15 },
    { id: "e3", source: "itomic", start: "11:00", end: "11:45", type: "TSV", learnerId: "L2", location: "Fade Lab (sample), 4 Demo Rd, Lower Hutt", travelMins: 10 },
    { id: "e4", source: "outlook", start: "12:30", end: "13:00", title: "Lunch / travel", location: "" },
    { id: "e5", source: "itomic", start: "13:30", end: "14:15", type: "TSV", learnerId: "L3", location: "Glow Rooms (sample), 88 Test Ave, Porirua", travelMins: 20 },
    { id: "e6", source: "outlook", start: "15:00", end: "15:30", title: "Employer call: prospective salon (lead)", location: "Phone" }
  ],

  // Unit standard numbers and titles below are MADE UP (99xxx) for the prototype.
  learners: {
    L1: {
      id: "L1", name: "Jamie Example", programme: "Commercial Hairdressing (sample)", programmeKey: "CHD",
      phase: "Q3 - Phase 2 (sample phase line)",
      employer: "Studio Sample", employerContact: "Pat Owner (sample)",
      started: "Mar 2026", unitsDone: 14, unitsTotal: 24,
      units: [
        { num: "99021", title: "Colour correction (sample)", key: /colou?r correction/i },
        { num: "99022", title: "Advanced cutting (sample)", key: /advanced cutting,/i },
        { num: "99023", title: "Salon consultation (sample)", key: /consultation unit/i }
      ],
      brief: {
        notes: "", finalsCohort: "Q4 2027 (sample)",
        programme: { name: "Commercial Hairdressing L3 (sample)", start: "2 March 2026", status: "Continuing", unitsRemaining: 10, creditsRemaining: 62, expectedEnd: "30 November 2027" },
        lastCompleted: { name: "Salon hygiene (sample)", credits: 4, reported: "12 November 2026" },
        workshop: "Wellington : Colour Workshop : 20/01/2027",
        tracker: { element: "Colour placement (sample)", outcome: "Competent", date: "28 November 2026" },
        lastTSV: { date: "16 October 2026", rating: "At Expectations", summary: "Good progress on colour; colour correction theory under way. Plan was to put the colour correction practical in for grading and start advanced cutting." },
        recent: [["4 December 2026", "Phone call", "Learner confirmed colour correction practical photos sent to HITO Support."], ["10 November 2026", "Workshop", "Attended the HITO colour workshop."]],
        older: ["September 2026 - evidence photos filed for salon hygiene unit"]
      },
      lastVisit: { date: "16 Oct 2026", notes: "Good progress on colour. Planned assessment for colour correction next visit. Employer happy with attendance." },
      concerns: []
    },
    L2: {
      id: "L2", name: "Riley Sample", programme: "Barbering (sample)", programmeKey: "BAR",
      employer: "Fade Lab (sample)", employerContact: "Chris Manager (sample)",
      started: "Jul 2026", unitsDone: 5, unitsTotal: 18,
      units: [
        { num: "99106", title: "Clipper fades (sample)", key: /clipper fades/i },
        { num: "99107", title: "Beard design (sample)", key: /beard design/i },
        { num: "99108", title: "Hot towel shave (sample)", key: /hot towel shave/i }
      ],
      brief: {
        notes: "Prefers text before visits (sample)", finalsCohort: "",
        programme: { name: "Barbering (sample)", start: "14 July 2026", status: "Continuing", unitsRemaining: 13, creditsRemaining: 81, expectedEnd: "14 July 2028" },
        lastCompleted: { name: "Clipper fades (sample)", credits: 6, reported: "2 December 2026" },
        workshop: "",
        tracker: { element: "Beard shaping (sample)", outcome: "Not yet competent", date: "26 November 2026" },
        lastTSV: { date: "22 October 2026", rating: "Below Expectations", summary: "Behind plan by about two units. Agreed a weekly practice model on Tuesdays." },
        recent: [["2 December 2026", "Result", "Clipper fades practical marked completed."]],
        older: ["August 2026 - enrolment documents filed (sample)"]
      },
      lastVisit: { date: "22 Oct 2026", notes: "Behind plan by about two units. Agreed weekly practice model on Tuesdays." },
      concerns: ["Progress behind plan (from last visit)"]
    },
    L3: {
      id: "L3", name: "Alex Demo", programme: "Beauty (sample)", programmeKey: "BEA",
      employer: "Glow Rooms (sample)", employerContact: "Sam Director (sample)",
      started: "Feb 2026", unitsDone: 19, unitsTotal: 22,
      units: [
        { num: "99320", title: "Skin analysis (sample)", key: /skin analysis/i },
        { num: "99321", title: "Facial treatments (sample)", key: /facial treatments/i },
        { num: "99322", title: "Waxing (sample)", key: /waxing unit|unit 99322/i }
      ],
      brief: {
        notes: "", finalsCohort: "Q1 2027 (sample)",
        programme: { name: "Beauty (sample)", start: "3 February 2025", status: "Continuing", unitsRemaining: 3, creditsRemaining: 18, expectedEnd: "1 December 2026" },
        lastCompleted: { name: "Skin analysis (sample)", credits: 5, reported: "9 December 2026" },
        workshop: "Wellington : Finals Prep : 15/02/2027",
        tracker: { element: "Facial case study (sample)", outcome: "Competent", date: "5 December 2026" },
        lastTSV: { date: "1 November 2026", rating: "At Expectations", summary: "Close to completion. Discussed final assessments and graduation timing." },
        recent: [],
        older: ["October 2026 - attended HITO skin workshop", "August 2026 - waxing attestation form received"]
      },
      lastVisit: { date: "1 Nov 2026", notes: "Close to completion. Discussed final assessments and graduation timing." },
      concerns: []
    }
  },

  // Canned transcripts, used when live speech-to-text is unavailable or for a quick demo.
  sampleTranscripts: {
    L1: "Visit with Jamie at Studio Sample, Pat the owner joined for the last ten minutes. Unit 99021 colour correction, the theory is done and the practical is in for grading. Unit 99022 advanced cutting, Jamie has started and is practising on a mannequin twice a week. On the floor Jamie is doing about six colour clients a week and doing all the blow dries on Saturdays. Pat said Jamie is a bit lazy with cleaning down the station at the end of the day. Training wise Jamie went to the HITO colour workshop in November and did a brand education session with the supplier. Plan for the next three months is to finish advanced cutting and start the consultation unit, with one model a week for cutting. Next visit in six weeks.",
    L2: "Kia ora, thanks for having me. Since last visit Riley has finished unit 99106 clipper fades and the assessment went well, it is completed. Unit 99107 beard design is in progress, Riley started practising on Tuesdays. On the floor Riley is doing about eight fades a day and handles walk-in clients on his own. Training is in-salon with Chris on Tuesday mornings. Riley said the shop cut his hours so he is working a second job at night and he has been a bit stressed lately. Chris said there isn't always someone to supervise him on Saturdays. We agreed Riley will do two beard designs a week and focus on beard design for the next three months. Next visit in four weeks.",
    L3: "Visit with Alex at Glow Rooms. Unit 99320 skin analysis is completed and signed off. Unit 99321 facial treatments, the case study is done and the practical still needs to be done. Waxing, unit 99322, the attestation form is done. On the floor Alex is booked for facials most days and takes the brow and lash clients. Alex attended the HITO skin workshop in October. Plan is to book the facial practical assessment and finish the final units before graduation. Next visit in eight weeks.",
    LEAD: "Called into Shine Salon (sample) on Main Street. Spoke to the owner, Taylor Sample, phone 021 000 0000. They have two juniors starting in February and are interested in apprenticeships. They want information on costs and the hairdressing programme. Follow up next week with a brochure and book a meeting."
  }
};
