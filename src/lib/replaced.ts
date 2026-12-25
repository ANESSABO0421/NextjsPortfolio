import type { FormKind } from "@/lib/paper/forms";

export interface ReplacedForm {
  /** The project that took over from it. */
  project: string;
  form: FormKind;
  paper: string;
  /** Colour of the paper it was printed on. */
  stock: string;
  software: string;
  /** A frame of the module that took its place. */
  screen: string;
}

const forms: ReplacedForm[] = [
  { project: "d-aide-nexus", form: "admission", paper: "Admission form", stock: "#fff", software: "One page that saves itself as you type.", screen: "/screens/admission.jpg" },
  { project: "d-aide-nexus", form: "receipt", paper: "Fee receipt", stock: "#ffd6e6", software: "Uploaded, then read: amount, UTR and date.", screen: "/screens/receipt.jpg" },
  { project: "d-aide-nexus", form: "statement", paper: "Bank statement", stock: "#fff", software: "Credits matched to receipts by themselves.", screen: "/screens/statement.jpg" },
  { project: "obsera", form: "attendance", paper: "Attendance register", stock: "#d9f5e2", software: "A tap to check in, confirmed by GPS and Wi-Fi.", screen: "/screens/attendance.jpg" },
  { project: "obsera", form: "leave", paper: "Leave application", stock: "#ffee9b", software: "Three approvals, a tap each, with quotas enforced.", screen: "/screens/leave.jpg" },
  { project: "obsera", form: "salary", paper: "Salary slip", stock: "#d3edff", software: "Worked out from attendance and leave, sent as a PDF.", screen: "/screens/salary.jpg" },
];

export const replacedBy = (project: string) => forms.filter((item) => item.project === project);
