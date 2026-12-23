window.SEED_DATA = {
  branches: [
    { id: "CS", name: "Computer Science & IT", code: "CS/IT" },
    { id: "DA", name: "Data Science & AI", code: "DA" }
  ],
  subjects: [
    {
      id: "os",
      branchId: "CS",
      name: "Operating Systems",
      topics: ["Process Scheduling", "Deadlocks", "Memory Management", "Paging & Virtual Memory", "Disk Scheduling"]
    },
    {
      id: "dbms",
      branchId: "CS",
      name: "Database Management Systems",
      topics: ["ER Model", "Normalization", "SQL", "Transactions & Concurrency", "Indexing (B/B+ Trees)"]
    },
    {
      id: "cn",
      branchId: "CS",
      name: "Computer Networks",
      topics: ["IP Addressing & Subnetting", "TCP/UDP", "Flow & Error Control", "Routing Algorithms", "Application Layer"]
    },
    {
      id: "toc",
      branchId: "CS",
      name: "Theory of Computation",
      topics: ["Regular Languages & DFA/NFA", "Context-Free Grammars", "Pushdown Automata", "Turing Machines", "Decidability"]
    },
    {
      id: "cd",
      branchId: "CS",
      name: "Compiler Design",
      topics: ["Lexical Analysis", "Parsing (LL/LR)", "Syntax Directed Translation", "Intermediate Code", "Code Optimization"]
    },
    {
      id: "dsa",
      branchId: "CS",
      name: "Data Structures & Algorithms",
      topics: ["Asymptotic Analysis", "Sorting & Searching", "Trees & Heaps", "Graphs", "Dynamic Programming"]
    },
    {
      id: "da_ml",
      branchId: "DA",
      name: "Machine Learning",
      topics: ["Supervised Learning", "Unsupervised Learning", "Bias-Variance Tradeoff", "Neural Networks"]
    }
  ],
  notes: [
    {
      id: "note_os_1",
      branchId: "CS",
      subjectId: "os",
      topic: "Deadlocks",
      points: [
        "Four necessary conditions for deadlock: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.",
        "Banker's Algorithm is used for deadlock avoidance by checking if the system stays in a safe state.",
        "Minimum resources needed to avoid deadlock with n processes each needing k resources is n*(k - 1) + 1."
      ],
      updatedBy: "Admin",
      updatedAt: "2026-12-20"
    },
    {
      id: "note_cn_1",
      branchId: "CS",
      subjectId: "cn",
      topic: "IP Addressing & Subnetting",
      points: [
        "Class B default subnet mask is 255.255.0.0 (/16), giving 16 host bits.",
        "Usable hosts per subnet = 2^h - 2, where h is the number of host bits."
      ],
      updatedBy: "Admin",
      updatedAt: "2026-12-21"
    }
  ],
  questions: [
    {
      id: "q1",
      branchId: "CS",
      subjectId: "os",
      topic: "Deadlocks",
      category: "pyq", // 'practice' or 'pyq'
      year: "2023",
      type: "NAT", // MCQ, MSQ, NAT
      text: "A system has 3 processes sharing 4 instances of the same resource type. Each process needs a maximum of 2 instances. What is the minimum number of instances required to guarantee deadlock freedom?",
      options: [],
      correctAnswer: "4",
      explanation: "Using n*(k - 1) + 1 = 3*(2 - 1) + 1 = 4 instances.",
      videoUrl: "",
      status: "approved",
      submittedBy: "Admin"
    },
    {
      id: "q2",
      branchId: "CS",
      subjectId: "os",
      topic: "Deadlocks",
      category: "practice",
      year: "",
      type: "MSQ",
      text: "Which of the following are necessary conditions for a deadlock to occur?",
      options: ["Mutual Exclusion", "Hold and Wait", "Preemption", "Circular Wait"],
      correctAnswer: [0, 1, 3],
      explanation: "No Preemption (not Preemption) is required along with Mutual Exclusion, Hold and Wait, and Circular Wait.",
      videoUrl: "",
      status: "approved",
      submittedBy: "Admin"
    },
    {
      id: "q3",
      branchId: "CS",
      subjectId: "cn",
      topic: "IP Addressing & Subnetting",
      category: "pyq",
      year: "2022",
      type: "MCQ",
      text: "How many usable host IP addresses are available in a /26 subnet?",
      options: ["30", "62", "64", "126"],
      correctAnswer: 1,
      explanation: "Host bits = 32 - 26 = 6. Usable hosts = 2^6 - 2 = 62.",
      videoUrl: "",
      status: "approved",
      submittedBy: "Admin"
    },
    {
      id: "q4",
      branchId: "CS",
      subjectId: "dbms",
      topic: "Normalization",
      category: "practice",
      year: "",
      type: "MCQ",
      text: "Which normal form eliminates all transitive dependencies of non-prime attributes on candidate keys?",
      options: ["1NF", "2NF", "3NF", "BCNF"],
      correctAnswer: 2,
      explanation: "3NF removes transitive dependencies of non-prime attributes on candidate keys.",
      videoUrl: "",
      status: "approved",
      submittedBy: "Admin"
    },
    {
      id: "q5",
      branchId: "CS",
      subjectId: "toc",
      topic: "Regular Languages & DFA/NFA",
      category: "pyq",
      year: "2021",
      type: "MCQ",
      text: "What is the minimum number of states in a DFA accepting all binary strings divisible by 3?",
      options: ["2", "3", "4", "6"],
      correctAnswer: 1,
      explanation: "Remainders mod 3 can be 0, 1, or 2 — requiring 3 states.",
      videoUrl: "",
      status: "approved",
      submittedBy: "Admin"
    },
    {
      id: "q6",
      branchId: "CS",
      subjectId: "dsa",
      topic: "Asymptotic Analysis",
      category: "practice",
      year: "",
      type: "NAT",
      text: "What is the worst-case height (in edges) of a complete binary tree with 15 nodes?",
      options: [],
      correctAnswer: "3",
      explanation: "floor(log2(15)) = 3 edges.",
      videoUrl: "",
      status: "approved",
      submittedBy: "Admin"
    }
  ],
  pendingQuestions: [],
  pendingNotes: [],
  testHistory: []
};
