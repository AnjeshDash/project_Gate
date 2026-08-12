import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SUBJECTS = [
  { name: "C Programming", slug: "c-programming", topics: ["Basics & Data Types", "Control Flow", "Functions", "Pointers", "Arrays & Strings", "Structures & Unions", "File I/O"] },
  { name: "Data Structures", slug: "data-structures", topics: ["Arrays & Linked Lists", "Stacks & Queues", "Trees", "Binary Search Trees", "Heaps", "Hashing", "Graphs"] },
  { name: "Algorithms", slug: "algorithms", topics: ["Complexity Analysis", "Sorting", "Searching", "Divide & Conquer", "Dynamic Programming", "Greedy", "Graph Algorithms", "Backtracking"] },
  { name: "Operating Systems", slug: "operating-systems", topics: ["Processes & Threads", "CPU Scheduling", "Process Synchronization", "Deadlocks", "Memory Management", "Virtual Memory", "File Systems", "I/O Systems"] },
  { name: "DBMS", slug: "dbms", topics: ["ER Model", "Relational Model", "SQL", "Normalization", "Transactions & Concurrency", "Indexing & Hashing", "Query Processing"] },
  { name: "Computer Networks", slug: "computer-networks", topics: ["OSI & TCP/IP", "Data Link Layer", "Network Layer", "Transport Layer", "Application Layer", "Network Security"] },
  { name: "Computer Organization and Architecture", slug: "coa", topics: ["Number Systems", "Boolean Algebra", "Combinational Circuits", "Sequential Circuits", "Processor Design", "Instruction Set Architecture", "Memory Hierarchy", "I/O Organization", "Pipelining"] },
  { name: "Theory of Computation", slug: "toc", topics: ["Regular Languages & FA", "Context-Free Grammars", "Pushdown Automata", "Turing Machines", "Decidability", "Complexity Theory"] },
  { name: "Compiler Design", slug: "compiler-design", topics: ["Lexical Analysis", "Syntax Analysis", "Semantic Analysis", "Intermediate Code", "Code Optimization", "Code Generation"] },
  { name: "Digital Logic", slug: "digital-logic", topics: ["Number Systems & Codes", "Boolean Functions", "Combinational Logic", "Sequential Logic", "Programmable Logic", "A/D and D/A"] },
  { name: "Engineering Mathematics", slug: "engineering-maths", topics: ["Linear Algebra", "Calculus", "Differential Equations", "Probability & Statistics", "Complex Variables", "Numerical Methods"] },
  { name: "Discrete Mathematics", slug: "discrete-maths", topics: ["Sets, Relations & Functions", "Propositional Logic", "Predicate Logic", "Graph Theory", "Combinatorics", "Group Theory"] },
  { name: "General Aptitude", slug: "general-aptitude", topics: ["Verbal Ability", "Numerical Ability", "Analytical Reasoning", "Spatial Reasoning"] },
];

async function main() {
  console.log("🌱 Seeding database...");

  // Users
  const adminPass = await bcrypt.hash("admin123456", 12);
  const userPass = await bcrypt.hash("user123456", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@gate2027.com" },
    update: {},
    create: { name: "Admin", email: "admin@gate2027.com", password: adminPass, role: "ADMIN" },
  });

  const user = await prisma.user.upsert({
    where: { email: "user@gate2027.com" },
    update: {},
    create: { name: "Demo User", email: "user@gate2027.com", password: userPass, role: "USER" },
  });

  console.log(`✅ Users: admin@gate2027.com / admin123456`);
  console.log(`✅ Users: user@gate2027.com / user123456`);

  // Subjects & Topics
  for (let si = 0; si < SUBJECTS.length; si++) {
    const s = SUBJECTS[si];
    const subject = await prisma.subject.upsert({
      where: { slug: s.slug },
      update: { order: si },
      create: { name: s.name, slug: s.slug, order: si, enabled: true },
    });

    for (let ti = 0; ti < s.topics.length; ti++) {
      const topicName = s.topics[ti];
      const topicSlug = topicName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await prisma.topic.upsert({
        where: { subjectId_slug: { subjectId: subject.id, slug: topicSlug } },
        update: { order: ti },
        create: { name: topicName, slug: topicSlug, subjectId: subject.id, order: ti, enabled: true },
      });
    }
    console.log(`✅ Subject: ${s.name} (${s.topics.length} topics)`);
  }

  // Sample questions for Operating Systems > CPU Scheduling
  const osSub = await prisma.subject.findUnique({ where: { slug: "operating-systems" } });
  const schedTopic = osSub ? await prisma.topic.findFirst({ where: { subjectId: osSub.id, slug: "cpu-scheduling" } }) : null;

  if (osSub && schedTopic) {
    const sampleQuestions = [
      {
        type: "MCQ" as const,
        content: "Which scheduling algorithm gives the **minimum average waiting time** for a given set of processes?",
        difficulty: "EASY" as const,
        marks: 1,
        negativeMarks: 0.333333,
        explanation: "Shortest Job First (SJF) minimises average waiting time by always scheduling the process with the shortest burst time next.",
        tags: ["scheduling", "sjf"],
        options: [
          { label: "A", content: "FCFS (First Come First Served)", isCorrect: false, order: 0 },
          { label: "B", content: "SJF (Shortest Job First)", isCorrect: true, order: 1 },
          { label: "C", content: "Round Robin", isCorrect: false, order: 2 },
          { label: "D", content: "Priority Scheduling", isCorrect: false, order: 3 },
        ],
      },
      {
        type: "NAT" as const,
        content: "Three processes arrive at time 0 with burst times 4, 2, and 6 ms respectively. Using **SJF non-preemptive** scheduling, what is the average waiting time (in ms)?",
        difficulty: "MEDIUM" as const,
        marks: 2,
        negativeMarks: 0,
        explanation: "Order: P2(2ms), P1(4ms), P3(6ms). Wait times: P2=0, P1=2, P3=6. Average = (0+2+6)/3 = **8/3 ≈ 2.67**",
        tags: ["sjf", "waiting-time", "nat"],
        natAnswer: { exactValue: null, minValue: 2.6, maxValue: 2.7, decimalPlaces: 2 },
        options: [],
      },
      {
        type: "MCQ" as const,
        content: "In **Round Robin** scheduling with a time quantum of 4ms, consider processes:\n\n| Process | Arrival | Burst |\n|---------|---------|-------|\n| P1 | 0 | 5 |\n| P2 | 1 | 3 |\n| P3 | 2 | 1 |\n\nWhat is the turnaround time of P1?",
        difficulty: "MEDIUM" as const,
        marks: 2,
        negativeMarks: 0.666667,
        explanation: "P1 runs 0–4 (4ms), then P2 runs 4–7 (3ms), then P3 runs 7–8 (1ms), then P1 resumes 8–9 (1ms remaining). TAT of P1 = 9 − 0 = **9ms**.",
        tags: ["round-robin", "turnaround"],
        options: [
          { label: "A", content: "5 ms", isCorrect: false, order: 0 },
          { label: "B", content: "8 ms", isCorrect: false, order: 1 },
          { label: "C", content: "9 ms", isCorrect: true, order: 2 },
          { label: "D", content: "12 ms", isCorrect: false, order: 3 },
        ],
      },
      {
        type: "MSQ" as const,
        content: "Which of the following scheduling algorithms are **preemptive**? (Select all that apply)",
        difficulty: "EASY" as const,
        marks: 2,
        negativeMarks: 0,
        explanation: "SRTF and Round Robin are preemptive. SJF non-preemptive and FCFS are non-preemptive.",
        tags: ["preemptive", "scheduling"],
        options: [
          { label: "A", content: "SRTF (Shortest Remaining Time First)", isCorrect: true, order: 0 },
          { label: "B", content: "SJF Non-Preemptive", isCorrect: false, order: 1 },
          { label: "C", content: "Round Robin", isCorrect: true, order: 2 },
          { label: "D", content: "FCFS", isCorrect: false, order: 3 },
        ],
      },
    ];

    for (const qData of sampleQuestions) {
      const { options, natAnswer, ...rest } = qData;
      const q = await prisma.question.create({
        data: {
          ...rest,
          subjectId: osSub.id,
          topicId: schedTopic.id,
          options: { create: options },
          natAnswer: natAnswer ? { create: natAnswer } : undefined,
        },
      });
    }

    // Create a sample test
    const test = await prisma.test.upsert({
      where: { id: "sample-cpu-test-01" },
      update: {},
      create: {
        id: "sample-cpu-test-01",
        name: "CPU Scheduling Test 01",
        slug: "cpu-scheduling-test-01",
        description: "Test your understanding of CPU scheduling algorithms",
        instructions: "Read each question carefully. For NAT questions, enter numeric answers. No negative marking for MSQ and NAT.",
        subjectId: osSub.id,
        topicId: schedTopic.id,
        duration: 30,
        difficulty: "MEDIUM",
        isPublished: true,
        totalMarks: 7,
      },
    });

    const questions = await prisma.question.findMany({ where: { topicId: schedTopic.id }, take: 4 });
    await prisma.testQuestion.deleteMany({ where: { testId: test.id } });
    await prisma.testQuestion.createMany({
      data: questions.map((q, i) => ({ testId: test.id, questionId: q.id, order: i })),
    });

    console.log(`✅ Sample test: "CPU Scheduling Test 01" (${questions.length} questions)`);
  }

  console.log("\n🎉 Seed complete!");
  console.log("   Admin: admin@gate2027.com / admin123456");
  console.log("   User:  user@gate2027.com  / user123456");
}

main().catch(console.error).finally(() => prisma.$disconnect());
