import { TutorialLesson } from '../types/ide';

export const TUTORIAL_LESSONS: TutorialLesson[] = [
  {
    id: 'py-basics-io',
    title: 'Python Standard Input & Formatting',
    languageId: 'python',
    level: 'Beginner',
    duration: '6 min',
    summary: 'Read user input from stdin, transform data safely, and print formatted results.',
    explanation: [
      'In an online compiler, interactive programs read data from the Standard Input (stdin) panel rather than blocking on a terminal prompt.',
      'Use sys.stdin.readline() or input() to read lines cleanly, strip whitespace, and handle defaults gracefully when input is omitted.',
      'f-strings let you interpolate expressions and control decimal precision directly inside string literals.',
    ],
    code: `import sys

line = sys.stdin.readline().strip() or "CodeNova"
words = line.split()
print(f"Greeting: Hello, {line}!")
print(f"Word count: {len(words)}")
`,
    sampleStdin: 'Ada Lovelace\n',
    exercisePrompt: 'Read a space-separated list of integers from stdin and print their sum.',
    testCases: [
      { id: 'tc-py-1', name: 'Positive integers', stdin: '4 8 15 16 23 42\n', expectedOutput: '108' },
      { id: 'tc-py-2', name: 'Includes negatives', stdin: '10 -3 5\n', expectedOutput: '12' },
    ],
  },
  {
    id: 'py-two-sum',
    title: 'Hash Maps: Two Sum Exercise',
    languageId: 'python',
    level: 'Practice',
    duration: '10 min',
    summary: 'Solve the classic O(n) Two Sum lookup challenge using a Python dictionary.',
    explanation: [
      'A brute-force nested loop checks every pair in O(n^2) time.',
      'By storing each seen value and its index in a dictionary, we can check if (target - current) already exists in O(1) average time.',
    ],
    code: `import sys

def two_sum(nums: list[int], target: int) -> tuple[int, int]:
    seen: dict[int, int] = {}
    for idx, val in enumerate(nums):
        comp = target - val
        if comp in seen:
            return seen[comp], idx
        seen[val] = idx
    return -1, -1

lines = [l.strip() for l in sys.stdin.read().splitlines() if l.strip()]
nums = [int(x) for x in lines[0].split()] if lines else [2, 7, 11, 15]
target = int(lines[1]) if len(lines) > 1 else 9
i, j = two_sum(nums, target)
print(f"{i} {j}")
`,
    sampleStdin: '2 7 11 15\n9\n',
    exercisePrompt: 'Given a line of integers and a second line with target sum, output the two 0-based indices.',
    testCases: [
      { id: 'tc-ts-1', name: 'Basic pair', stdin: '2 7 11 15\n9\n', expectedOutput: '0 1' },
      { id: 'tc-ts-2', name: 'Middle indices', stdin: '3 2 4\n6\n', expectedOutput: '1 2' },
    ],
  },
  {
    id: 'js-array-pipelines',
    title: 'JavaScript Functional Array Pipelines',
    languageId: 'javascript',
    level: 'Beginner',
    duration: '7 min',
    summary: 'Chain filter, map, and reduce to transform collections cleanly in Node.js.',
    explanation: [
      'Higher-order array methods let you express data transformations declaratively without mutating original arrays.',
      'Use filter() to keep matching items, map() to project each item, and reduce() to aggregate into a final value.',
    ],
    code: `const orders = [
  { id: 1, status: 'paid', total: 45 },
  { id: 2, status: 'cancelled', total: 120 },
  { id: 3, status: 'paid', total: 85 },
  { id: 4, status: 'paid', total: 30 },
];

const paidRevenue = orders
  .filter((o) => o.status === 'paid')
  .map((o) => o.total)
  .reduce((acc, n) => acc + n, 0);

console.log('Paid revenue: $' + paidRevenue);
`,
  },
  {
    id: 'ts-generics',
    title: 'TypeScript Generics & Type Guards',
    languageId: 'typescript',
    level: 'Intermediate',
    duration: '8 min',
    summary: 'Write reusable, strongly typed utility functions with TypeScript generics.',
    explanation: [
      'Generics allow functions and data structures to preserve exact caller types instead of falling back to any.',
      'Pair generics with discriminated unions so the TypeScript compiler verifies every branch at compile time.',
    ],
    code: `type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function divide(a: number, b: number): Result<number> {
  if (b === 0) return { ok: false, error: 'Division by zero' };
  return { ok: true, data: a / b };
}

for (const [a, b] of [[20, 4], [10, 0]]) {
  const res = divide(a, b);
  if (res.ok) {
    console.log(\`\${a} / \${b} = \${res.data}\`);
  } else {
    console.log(\`Error: \${res.error}\`);
  }
}
`,
  },
  {
    id: 'cpp-stl-vectors',
    title: 'C++ STL Vectors & Sorting',
    languageId: 'cpp',
    level: 'Beginner',
    duration: '8 min',
    summary: 'Master std::vector, custom comparator lambdas, and fast standard I/O in C++.',
    explanation: [
      'std::vector provides contiguous dynamic memory with O(1) amortized push_back and cache-friendly iteration.',
      'Combining std::sort with a lambda comparator lets you rank structured records cleanly in a single line.',
    ],
    code: `#include <iostream>
#include <vector>
#include <algorithm>
#include <string>

struct Student {
    std::string name;
    int score;
};

int main() {
    std::vector<Student> roster = {{"Liam", 88}, {"Nora", 96}, {"Kai", 91}};
    std::sort(roster.begin(), roster.end(), [](const Student& a, const Student& b) {
        return a.score > b.score;
    });

    for (const auto& s : roster) {
        std::cout << s.name << ": " << s.score << "\\n";
    }
    return 0;
}
`,
  },
  {
    id: 'sql-joins-groups',
    title: 'SQL Joins & Aggregations',
    languageId: 'sqlite',
    level: 'Beginner',
    duration: '9 min',
    summary: 'Combine normalized tables with INNER JOIN and summarize metrics using GROUP BY.',
    explanation: [
      'Relational schemas split entities into separate tables linked by foreign keys to eliminate duplicated data.',
      'JOIN reconnects related rows on query execution, while GROUP BY aggregates values with COUNT, SUM, and AVG.',
    ],
    code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT);
CREATE TABLE enrollments (course_id INTEGER, student TEXT);

INSERT INTO courses VALUES (1, 'Algorithms'), (2, 'Databases');
INSERT INTO enrollments VALUES (1, 'Amina'), (1, 'Lucas'), (2, 'Amina'), (1, 'Mei');

SELECT c.title, COUNT(e.student) AS enrolled
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id
GROUP BY c.id, c.title
ORDER BY enrolled DESC;
`,
  },
  {
    id: 'rust-ownership',
    title: 'Rust Ownership & Borrowing Basics',
    languageId: 'rust',
    level: 'Intermediate',
    duration: '10 min',
    summary: 'Understand move semantics and immutable references without garbage collection.',
    explanation: [
      'Every value in Rust has a single owner. When the owner leaves scope, memory is freed deterministically.',
      'Passing a reference (&T) lets functions read data without taking ownership, preventing dangling pointers at compile time.',
    ],
    code: `fn word_count(text: &str) -> usize {
    text.split_whitespace().count()
}

fn main() {
    let message = String::from("Ownership prevents data races at compile time");
    let count = word_count(&message);
    println!("Sentence: {}", message);
    println!("Word count: {}", count);
}
`,
  },
  {
    id: 'web-dom-events',
    title: 'Interactive DOM & Event Listeners',
    languageId: 'web-playground',
    level: 'Beginner',
    duration: '7 min',
    summary: 'Update DOM elements dynamically in response to user input inside the Web Playground.',
    explanation: [
      'Modern web interfaces respond to click and input events by updating textContent safely (avoiding raw HTML injection).',
      'Open this example in CodeNova Web Playground to experiment with live HTML/CSS/JS rendering.',
    ],
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f1f5f9; padding: 2rem; }
    button { background: #3b82f6; color: #fff; border: 0; padding: 0.6rem 1.2rem; border-radius: 8px; cursor: pointer; font-weight: 600; }
    #output { margin-top: 1rem; color: #93c5fd; font-size: 1.1rem; }
  </style>
</head>
<body>
  <h2>DOM Event Practice</h2>
  <button id="pingBtn">Trigger Event</button>
  <p id="output">Clicks: 0</p>
  <script>
    let clicks = 0;
    document.getElementById('pingBtn').addEventListener('click', () => {
      clicks += 1;
      document.getElementById('output').textContent = 'Clicks: ' + clicks;
      console.log('Button clicked', clicks);
    });
  </script>
</body>
</html>
`,
  },
];
