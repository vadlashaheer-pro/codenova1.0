import { ProjectTemplate } from '../types/ide';

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'tpl-python-multifile',
    name: 'Python Modular CLI',
    description: 'Multi-file Python project with a helper module, JSON configuration, and unit test cases.',
    languageId: 'python',
    category: 'Multi-File',
    isWebProject: false,
    files: [
      {
        path: 'main.py',
        name: 'main.py',
        content: `import json
import sys
from helpers import summarize_scores

def main():
    with open("config.json", "r", encoding="utf-8") as f:
        cfg = json.load(f)

    raw = sys.stdin.read().strip()
    scores = [float(x) for x in raw.split()] if raw else cfg["default_scores"]
    report = summarize_scores(scores)

    print(f"Project: {cfg['app_name']}")
    print(f"Count: {report['count']} | Mean: {report['mean']:.2f} | Max: {report['max']:.2f}")

if __name__ == "__main__":
    main()
`,
      },
      {
        path: 'helpers.py',
        name: 'helpers.py',
        content: `def summarize_scores(values: list[float]) -> dict[str, float]:
    if not values:
        return {"count": 0, "mean": 0.0, "max": 0.0}
    return {
        "count": len(values),
        "mean": sum(values) / len(values),
        "max": max(values),
    }
`,
      },
      {
        path: 'config.json',
        name: 'config.json',
        content: `{
  "app_name": "CodeNova Score Analyzer",
  "default_scores": [88, 94, 79, 91, 86]
}
`,
      },
      {
        path: 'README.md',
        name: 'README.md',
        content: `# Python Modular CLI\n\nDemonstrates multi-file Python execution inside CodeNova.\nPass space-separated numbers via **Standard Input** to override defaults.\n`,
      },
    ],
    testCases: [
      {
        name: 'Default config scores',
        stdin: '',
        expectedOutput: 'Project: CodeNova Score Analyzer\nCount: 5 | Mean: 87.60 | Max: 94.00',
      },
      {
        name: 'Custom stdin numbers',
        stdin: '10 20 30 40',
        expectedOutput: 'Project: CodeNova Score Analyzer\nCount: 4 | Mean: 25.00 | Max: 40.00',
      },
    ],
  },
  {
    id: 'tpl-web-portfolio',
    name: 'Interactive Web App',
    description: 'Multi-file HTML, CSS, and JavaScript web playground with live responsive preview and console output.',
    languageId: 'web-playground',
    category: 'Web',
    isWebProject: true,
    files: [
      {
        path: 'index.html',
        name: 'index.html',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CodeNova Web Studio</title>
</head>
<body>
  <main class="shell">
    <header class="hero">
      <p class="kicker">Live Web Playground</p>
      <h1>Build &amp; Preview Instantly</h1>
      <p class="lead">Edit HTML, CSS, and JavaScript side by side with isolated live rendering and console diagnostics.</p>
    </header>

    <section class="panel">
      <div class="input-row">
        <input id="taskInput" type="text" placeholder="Add a sprint task..." />
        <button id="addBtn" type="button">Add Task</button>
      </div>
      <ul id="taskList" class="task-list"></ul>
    </section>
  </main>
</body>
</html>
`,
      },
      {
        path: 'style.css',
        name: 'style.css',
        content: `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #0b1120;
  color: #e2e8f0;
  min-height: 100vh;
  padding: 2rem 1.25rem;
}
.shell {
  max-width: 640px;
  margin: 0 auto;
}
.kicker {
  font-size: 0.78rem;
  color: #60a5fa;
  font-weight: 600;
  margin-bottom: 0.5rem;
}
h1 {
  font-size: 1.9rem;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}
.lead {
  color: #94a3b8;
  line-height: 1.55;
  margin-bottom: 1.75rem;
}
.panel {
  background: #111827;
  border: 1px solid #1e293b;
  border-radius: 12px;
  padding: 1.25rem;
}
.input-row {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
}
input {
  flex: 1;
  background: #0b1120;
  border: 1px solid #334155;
  color: #f8fafc;
  padding: 0.65rem 0.9rem;
  border-radius: 8px;
  font-size: 0.95rem;
}
button {
  background: #2563eb;
  color: white;
  border: none;
  padding: 0.65rem 1.1rem;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}
button:hover { background: #1d4ed8; }
.task-list {
  list-style: none;
  display: grid;
  gap: 0.5rem;
}
.task-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.7rem 0.9rem;
  background: #0f172a;
  border: 1px solid #1e293b;
  border-radius: 8px;
  font-size: 0.92rem;
}
.task-item button {
  background: transparent;
  color: #94a3b8;
  padding: 0.25rem 0.5rem;
  font-size: 0.8rem;
}
.task-item button:hover { color: #f87171; background: rgba(239,68,68,0.1); }
`,
      },
      {
        path: 'script.js',
        name: 'script.js',
        content: `const input = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const list = document.getElementById('taskList');

const tasks = ['Configure Monaco editor', 'Connect Judge0 sandbox', 'Launch CodeNova'];

function render() {
  list.innerHTML = '';
  tasks.forEach((task, idx) => {
    const li = document.createElement('li');
    li.className = 'task-item';
    const label = document.createElement('span');
    label.textContent = task;
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.onclick = () => {
      tasks.splice(idx, 1);
      console.log('Removed task:', task);
      render();
    };
    li.append(label, remove);
    list.appendChild(li);
  });
}

addBtn.addEventListener('click', () => {
  const val = input.value.trim();
  if (!val) return;
  tasks.unshift(val);
  input.value = '';
  console.log('Added task:', val);
  render();
});

console.log('Web Playground initialized with', tasks.length, 'tasks');
render();
`,
      },
    ],
  },
  {
    id: 'tpl-cpp-algorithms',
    name: 'C++ Competitive Starter',
    description: 'Fast I/O C++17 template for algorithm problems with built-in test runner cases.',
    languageId: 'cpp',
    category: 'Algorithms',
    isWebProject: false,
    files: [
      {
        path: 'main.cpp',
        name: 'main.cpp',
        content: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

// Reads N followed by N integers and prints the sorted unique values.
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) {
        cout << "Provide input: N followed by N integers\\n";
        return 0;
    }

    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    sort(a.begin(), a.end());
    a.erase(unique(a.begin(), a.end()), a.end());

    for (size_t i = 0; i < a.size(); ++i) {
        cout << a[i] << (i + 1 < a.size() ? " " : "\\n");
    }
    return 0;
}
`,
      },
    ],
    testCases: [
      { name: 'Duplicates removed', stdin: '6\n5 2 8 2 5 1\n', expectedOutput: '1 2 5 8' },
      { name: 'Already sorted', stdin: '4\n10 20 30 40\n', expectedOutput: '10 20 30 40' },
    ],
  },
  {
    id: 'tpl-sqlite-analytics',
    name: 'SQLite Revenue Analytics',
    description: 'Relational SQL schema with joins and aggregation queries executed on SQLite 3.',
    languageId: 'sqlite',
    category: 'Database',
    isWebProject: false,
    files: [
      {
        path: 'query.sql',
        name: 'query.sql',
        content: `CREATE TABLE teams (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE deployments (
  id INTEGER PRIMARY KEY,
  team_id INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL,
  status TEXT NOT NULL,
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

INSERT INTO teams (id, name) VALUES (1, 'Compiler Core'), (2, 'Web Studio'), (3, 'Cloud Infra');

INSERT INTO deployments (team_id, duration_ms, status) VALUES
  (1, 320, 'success'),
  (1, 290, 'success'),
  (2, 410, 'success'),
  (2, 520, 'failed'),
  (3, 195, 'success');

SELECT
  t.name AS team,
  COUNT(d.id) AS total_runs,
  SUM(CASE WHEN d.status = 'success' THEN 1 ELSE 0 END) AS succeeded,
  ROUND(AVG(d.duration_ms), 1) AS avg_ms
FROM teams t
JOIN deployments d ON d.team_id = t.id
GROUP BY t.id, t.name
ORDER BY avg_ms ASC;
`,
      },
    ],
  },
  {
    id: 'tpl-rust-cli',
    name: 'Rust Word Frequency',
    description: 'Memory-safe Rust program analyzing word frequency from standard input.',
    languageId: 'rust',
    category: 'Starter',
    isWebProject: false,
    files: [
      {
        path: 'main.rs',
        name: 'main.rs',
        content: `use std::collections::BTreeMap;
use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    let _ = io::stdin().read_to_string(&mut input);
    let text = if input.trim().is_empty() {
        "rust makes systems programming fast safe and reliable fast"
    } else {
        input.trim()
    };

    let mut freq: BTreeMap<String, usize> = BTreeMap::new();
    for word in text.split_whitespace() {
        let clean = word.to_lowercase();
        *freq.entry(clean).or_insert(0) += 1;
    }

    for (word, count) in freq {
        println!("{}: {}", word, count);
    }
}
`,
      },
    ],
  },
  {
    id: 'tpl-go-concurrency',
    name: 'Go Worker Pipeline',
    description: 'Idiomatic Go program processing jobs with goroutines and channels.',
    languageId: 'go',
    category: 'Starter',
    isWebProject: false,
    files: [
      {
        path: 'main.go',
        name: 'main.go',
        content: `package main

import (
	"fmt"
	"sync"
)

func main() {
	jobs := []int{3, 5, 7, 9, 11}
	results := make(chan string, len(jobs))
	var wg sync.WaitGroup

	for _, n := range jobs {
		wg.Add(1)
		go func(val int) {
			defer wg.Done()
			results <- fmt.Sprintf("%d^2 = %d", val, val*val)
		}(n)
	}

	wg.Wait()
	close(results)

	fmt.Println("CodeNova Go Concurrent Results:")
	for line := range results {
		fmt.Println(" ", line)
	}
}
`,
      },
    ],
  },
];
