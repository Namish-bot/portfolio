import type { ThemeId } from "./themes";

/** Every fact on the site lives here. Source: Namish_Resume.pdf. */

export const person = {
  name: "Namish C",
  role: "Computer Vision & Machine Learning Engineer",
  location: "Hyderabad, India",
  email: "namish.clover.772@gmail.com",
  github: "https://github.com/Namish-bot",
  // The résumé also lists a phone number. It is left out on purpose: public
  // pages get scraped. Add it here if you want it shown.
} as const;

export const education = {
  school: "Malla Reddy College of Engineering and Technology (MRCET)",
  degree: "B.Tech in Computer Science and Engineering (AI & ML)",
  years: "2023 – 2027",
} as const;

export const publication = {
  title:
    "ProtoTrust: Prototype-Guided Trust Estimation for Industry Anomaly Detection",
  venue: "ThinkAI 2026 (Springer CCIS)",
  status: "Accepted and presented",
} as const;

export type ProjectId =
  | "prototrust" | "trustrag" | "liad" | "crowd" | "landing" | "activity";

export type Project = {
  id: ProjectId;
  room: ThemeId;
  name: string;
  subtitle: string;
  year?: string;
  stack: string[];
  summary: string;
  metrics: { value: string; label: string }[];
  /** Screenshot in /public/projects. Shown under the text when set. */
  image?: { src: string; alt: string };
};

export const projects: Project[] = [
  {
    id: "prototrust",
    room: "white",
    name: "ProtoTrust",
    subtitle: "Trustworthy industrial anomaly detection",
    year: "2026",
    stack: ["PyTorch", "DINOv2", "MVTec AD"],
    summary:
      "A prototype-based defect classifier on frozen DINOv2 features, with a Trust Reliability Score that says when a prediction should be believed. Runs on a 4 GB laptop GPU.",
    metrics: [
      { value: "0.923", label: "mean detection AUROC, 15 MVTec AD categories" },
      { value: "0.717", label: "AUROC separating correct from wrong predictions" },
      { value: "0.185 → 0.152", label: "calibration error (ECE)" },
    ],
  },
  {
    id: "trustrag",
    room: "olive",
    name: "TrustRAG",
    subtitle: "Retrieval-augmented defect reports",
    year: "2026",
    stack: ["DINOv2", "FAISS", "Qwen2.5-VL"],
    summary:
      "Retrieves similar labelled parts and has a vision-language model write an evidence-cited defect report, with a claim-level hallucination check. Replicated on VisA.",
    metrics: [
      { value: "0.254 → 0.590", label: "accuracy with retrieval, 1,723 MVTec AD queries" },
      { value: "2,161", label: "VisA queries in the replication" },
    ],
  },
  {
    id: "liad",
    room: "gold",
    name: "LIAD",
    subtitle: "Lifelong industrial anomaly detection",
    year: "2026",
    stack: ["PatchCore", "FastAPI", "PostgreSQL", "Flutter"],
    summary:
      "A training-free detector that learns new products with no weight updates, using one memory bank per product. Shipped as an API with an Android client.",
    metrics: [
      { value: "0.983", label: "image AUROC on MVTec AD, vs 0.861 for one merged bank" },
      { value: "0.971 / 0.954", label: "macro precision / recall" },
      { value: "718", label: "tests in the suite" },
    ],
  },
  {
    id: "crowd",
    room: "white",
    name: "Crowd Counting",
    subtitle: "Region-of-interest estimation for transit",
    year: "2025",
    stack: ["YOLO-CROWD", "CSRNet", "OpenCV", "Ultralytics"],
    summary:
      "Tracks passenger flow and crowd density from video, with detection, counting and density mapping inside user-defined regions.",
    metrics: [],
  },
  {
    id: "landing",
    room: "olive",
    name: "Landing Page Generator",
    subtitle: "Hyper-personalized, with a cold-start strategy",
    stack: ["Python", "Flask", "PostgreSQL"],
    summary:
      "A recommendation engine that turns user preferences and behaviour into personalized landing pages. Placed 4th at NetElixir 2.0.",
    metrics: [
      { value: "100", label: "engineered behavioural and demographic features" },
      { value: "10+", label: "user parameters analysed" },
    ],
  },
  {
    id: "activity",
    room: "gold",
    name: "Human Activity Recognition",
    subtitle: "Physical activity from sensor data",
    year: "2025",
    stack: ["Python", "Deep Learning"],
    summary:
      "A pipeline that classifies physical activities from sensor data, with noise filtering and feature extraction.",
    metrics: [],
  },
];

export const competitions = [
  {
    result: "3rd", place: "3rd place", event: "Recon2Root CTF", year: "2026",
    detail: "A cybersecurity Capture The Flag competition.",
  },
  {
    result: "4th", place: "4th place", event: "NetElixir 2.0 Hackathon", year: "2025",
    detail: "Built a landing page generator with a cold-start strategy under a strict time limit.",
  },
  {
    result: "100", place: "100% score", event: "GridLock Hackathon (Flipkart x H2S)", year: "2026",
    detail: "Cleared all coding and algorithmic rounds.",
  },
] as const;

/** `used` comes from the project stacks on the résumé. Leave it out where the résumé names none. */
export type Skill = { id: string; name: string; used?: string };

export const languages: Skill[] = [
  { id: "python", name: "Python", used: "Landing Page Generator and Human Activity Recognition" },
  { id: "c", name: "C" },
  { id: "sql", name: "SQL", used: "LIAD and Landing Page Generator, on PostgreSQL" },
  { id: "javascript", name: "JavaScript" },
  { id: "php", name: "PHP" },
  { id: "perl", name: "Perl" },
];

export const tools: Skill[] = [
  { id: "pytorch", name: "PyTorch", used: "ProtoTrust" },
  { id: "opencv", name: "OpenCV", used: "Crowd Counting" },
  { id: "fastapi", name: "FastAPI", used: "LIAD's service" },
  { id: "postgresql", name: "PostgreSQL", used: "LIAD and Landing Page Generator" },
  { id: "flutter", name: "Flutter", used: "LIAD's Android client" },
  { id: "git", name: "Git" },
];

export const alsoUsed = [
  "DINOv2", "PatchCore", "YOLO", "CSRNet", "Ultralytics", "FAISS", "RAG",
  "Vision-language models", "Hadoop", "MapReduce", "DevOps (basics)",
] as const;
