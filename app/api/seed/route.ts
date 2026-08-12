// ONE-TIME seed endpoint — DELETE this file after seeding in production!
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SUBJECTS = [
  { name: "C Programming", slug: "c-programming", topics: ["Basics & Data Types","Control Flow","Functions","Pointers","Arrays & Strings","Structures & Unions","File I/O"] },
  { name: "Data Structures", slug: "data-structures", topics: ["Arrays & Linked Lists","Stacks & Queues","Trees","Binary Search Trees","Heaps","Hashing","Graphs"] },
  { name: "Algorithms", slug: "algorithms", topics: ["Complexity Analysis","Sorting","Searching","Divide & Conquer","Dynamic Programming","Greedy","Graph Algorithms","Backtracking"] },
  { name: "Operating Systems", slug: "operating-systems", topics: ["Processes & Threads","CPU Scheduling","Process Synchronization","Deadlocks","Memory Management","Virtual Memory","File Systems","I/O Systems"] },
  { name: "DBMS", slug: "dbms", topics: ["ER Model","Relational Model","SQL","Normalization","Transactions & Concurrency","Indexing & Hashing","Query Processing"] },
  { name: "Computer Networks", slug: "computer-networks", topics: ["OSI & TCP/IP","Data Link Layer","Network Layer","Transport Layer","Application Layer","Network Security"] },
  { name: "Computer Organization and Architecture", slug: "coa", topics: ["Number Systems","Boolean Algebra","Combinational Circuits","Sequential Circuits","Processor Design","Instruction Set Architecture","Memory Hierarchy","I/O Organization","Pipelining"] },
  { name: "Theory of Computation", slug: "toc", topics: ["Regular Languages & FA","Context-Free Grammars","Pushdown Automata","Turing Machines","Decidability","Complexity Theory"] },
  { name: "Compiler Design", slug: "compiler-design", topics: ["Lexical Analysis","Syntax Analysis","Semantic Analysis","Intermediate Code","Code Optimization","Code Generation"] },
  { name: "Digital Logic", slug: "digital-logic", topics: ["Number Systems & Codes","Boolean Functions","Combinational Logic","Sequential Logic","Programmable Logic","A/D and D/A"] },
  { name: "Engineering Mathematics", slug: "engineering-maths", topics: ["Linear Algebra","Calculus","Differential Equations","Probability & Statistics","Complex Variables","Numerical Methods"] },
  { name: "Discrete Mathematics", slug: "discrete-maths", topics: ["Sets, Relations & Functions","Propositional Logic","Predicate Logic","Graph Theory","Combinatorics","Group Theory"] },
  { name: "General Aptitude", slug: "general-aptitude", topics: ["Verbal Ability","Numerical Ability","Analytical Reasoning","Spatial Reasoning"] },
];

export async function GET(req: NextRequest) {
  const auth = req.headers.get("x-seed-key");
  if (auth !== (process.env.SEED_KEY ?? "gate2027seed")) {
    return NextResponse.json({ error: "Unauthorized. Pass header: x-seed-key: gate2027seed" }, { status: 401 });
  }

  const results: string[] = [];

  // Admin user
  const adminPass = await bcrypt.hash("admin123456", 12);
  await prisma.user.upsert({
    where: { email: "admin@gate2027.com" },
    update: {},
    create: { name: "Admin", email: "admin@gate2027.com", password: adminPass, role: "ADMIN" },
  });
  const userPass = await bcrypt.hash("user123456", 12);
  await prisma.user.upsert({
    where: { email: "user@gate2027.com" },
    update: {},
    create: { name: "Demo User", email: "user@gate2027.com", password: userPass, role: "USER" },
  });
  results.push("✅ Users created");

  // Subjects + Topics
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
    results.push(`✅ ${s.name} (${s.topics.length} topics)`);
  }

  // Sample questions for OS > CPU Scheduling
  const osSub = await prisma.subject.findUnique({ where: { slug: "operating-systems" } });
  const schedTopic = osSub ? await prisma.topic.findFirst({ where: { subjectId: osSub.id, slug: "cpu-scheduling" } }) : null;

  if (osSub && schedTopic) {
    const existing = await prisma.question.count({ where: { topicId: schedTopic.id } });
    if (existing === 0) {
      const q1 = await prisma.question.create({
        data: {
          type: "MCQ", content: "Which scheduling algorithm gives the **minimum average waiting time** for a given set of processes?",
          difficulty: "EASY", marks: 1, negativeMarks: 0.333333, subjectId: osSub.id, topicId: schedTopic.id,
          explanation: "Shortest Job First (SJF) minimises average waiting time by always picking the shortest burst next.",
          tags: ["scheduling","sjf"],
          options: { create: [
            { label:"A", content:"FCFS (First Come First Served)", isCorrect:false, order:0 },
            { label:"B", content:"SJF (Shortest Job First)", isCorrect:true, order:1 },
            { label:"C", content:"Round Robin", isCorrect:false, order:2 },
            { label:"D", content:"Priority Scheduling", isCorrect:false, order:3 },
          ]},
        },
      });
      const q2 = await prisma.question.create({
        data: {
          type: "NAT", content: "Three processes arrive at time 0 with burst times 4, 2, 6 ms. Using **SJF non-preemptive**, the average waiting time (in ms) is ___",
          difficulty: "MEDIUM", marks: 2, negativeMarks: 0, subjectId: osSub.id, topicId: schedTopic.id,
          explanation: "Order: P2(2), P1(4), P3(6). Waits: 0, 2, 6. Avg = 8/3 ≈ 2.67",
          tags: ["sjf","nat"],
          natAnswer: { create: { exactValue: null, minValue: 2.6, maxValue: 2.7, decimalPlaces: 2 } },
        },
      });
      const q3 = await prisma.question.create({
        data: {
          type: "MSQ", content: "Which of the following scheduling algorithms are **preemptive**? (Select all that apply)",
          difficulty: "EASY", marks: 2, negativeMarks: 0, subjectId: osSub.id, topicId: schedTopic.id,
          explanation: "SRTF and Round Robin are preemptive. SJF non-preemptive and FCFS are not.",
          tags: ["preemptive","scheduling"],
          options: { create: [
            { label:"A", content:"SRTF (Shortest Remaining Time First)", isCorrect:true, order:0 },
            { label:"B", content:"SJF Non-Preemptive", isCorrect:false, order:1 },
            { label:"C", content:"Round Robin", isCorrect:true, order:2 },
            { label:"D", content:"FCFS", isCorrect:false, order:3 },
          ]},
        },
      });

      // Sample test
      const test = await prisma.test.create({
        data: {
          name:"CPU Scheduling Test 01", slug:"cpu-scheduling-test-01",
          description:"Test your understanding of CPU scheduling algorithms",
          instructions:"Read each question carefully. For NAT questions, enter numeric answers only.",
          subjectId: osSub.id, topicId: schedTopic.id,
          duration:30, difficulty:"MEDIUM", isPublished:true, totalMarks:5,
        },
      });
      await prisma.testQuestion.createMany({
        data:[
          { testId:test.id, questionId:q1.id, order:0 },
          { testId:test.id, questionId:q2.id, order:1 },
          { testId:test.id, questionId:q3.id, order:2 },
        ],
      });
      results.push("✅ Sample test: CPU Scheduling Test 01 (3 questions)");
    }
  }

  return NextResponse.json({ success: true, results });
}
