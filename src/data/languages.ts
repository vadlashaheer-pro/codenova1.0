import { LanguageDefinition, LanguageCategory } from '../types/ide';

export const LANGUAGE_CATEGORIES: { id: LanguageCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Languages' },
  { id: 'popular', label: 'Popular' },
  { id: 'web', label: 'Web Development' },
  { id: 'scripting', label: 'Systems & Scripting' },
  { id: 'database', label: 'Database' },
];

export const LANGUAGE_REGISTRY: LanguageDefinition[] = [
  // =========================================================================
  // A. POPULAR LANGUAGES
  // =========================================================================
  {
    id: 'python',
    name: 'Python',
    shortName: 'PY',
    category: 'popular',
    extension: 'py',
    defaultFileName: 'main.py',
    monacoLanguage: 'python',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed execution via Judge0 CE (supports multi-file projects)',
    supportsMultiFile: true,
    versions: [
      { id: 113, label: 'Python 3.14.0' },
      { id: 109, label: 'Python 3.13.2' },
      { id: 100, label: 'Python 3.12.5' },
      { id: 92, label: 'Python 3.11.2' },
      { id: 71, label: 'Python 3.8.1' },
      { id: 70, label: 'Python 2.7.17' },
    ],
    defaultVersionId: 100,
    description: 'High-level, expressive general-purpose language widely used for backend services, scripting, automation, and data engineering.',
    useCases: ['Backend APIs', 'Data Science', 'Automation', 'Algorithms'],
    accentColor: '#3B82F6',
    docsUrl: 'https://docs.python.org/3/',
    sampleStdin: 'Ada Lovelace\n',
    starterCode: `import sys

def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    for _ in range(2, n):
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

def main():
    name = sys.stdin.readline().strip() or "Developer"
    print(f"Welcome to CodeNova, {name}!")
    print("First 10 Fibonacci numbers:", fibonacci(10))

if __name__ == "__main__":
    main()
`,
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    shortName: 'JS',
    category: 'popular',
    extension: 'js',
    defaultFileName: 'index.js',
    monacoLanguage: 'javascript',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Node.js execution via Judge0 CE (supports multi-file projects)',
    supportsMultiFile: true,
    versions: [
      { id: 102, label: 'Node.js 22.08.0' },
      { id: 97, label: 'Node.js 20.17.0' },
      { id: 93, label: 'Node.js 18.15.0' },
      { id: 63, label: 'Node.js 12.14.0' },
    ],
    defaultVersionId: 102,
    description: 'Ubiquitous scripting language powering interactive web interfaces, Node.js servers, and full-stack cloud tooling.',
    useCases: ['Web Apps', 'Node.js Servers', 'CLI Tools', 'Full-Stack'],
    accentColor: '#EAB308',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    sampleStdin: 'CodeNova\n',
    starterCode: `const fs = require('fs');

const input = fs.readFileSync(0, 'utf8').trim() || 'CodeNova';

const metrics = [14, 28, 42, 56, 70];
const total = metrics.reduce((sum, n) => sum + n, 0);

console.log(\`Hello from Node.js, \${input}!\`);
console.log(\`Sum: \${total} | Average: \${(total / metrics.length).toFixed(1)}\`);
`,
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    shortName: 'TS',
    category: 'popular',
    extension: 'ts',
    defaultFileName: 'main.ts',
    monacoLanguage: 'typescript',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed TypeScript compilation & execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [
      { id: 101, label: 'TypeScript 5.6.2' },
      { id: 94, label: 'TypeScript 5.0.3' },
      { id: 74, label: 'TypeScript 3.7.4' },
    ],
    defaultVersionId: 101,
    description: 'Statically typed superset of JavaScript that scales cleanly across large production web and server codebases.',
    useCases: ['Enterprise Web', 'Type-Safe APIs', 'SDKs', 'Full-Stack'],
    accentColor: '#2563EB',
    docsUrl: 'https://www.typescriptlang.org/docs/',
    starterCode: `interface Task {
  id: number;
  title: string;
  completed: boolean;
}

const tasks: Task[] = [
  { id: 1, title: 'Design architecture', completed: true },
  { id: 2, title: 'Implement compiler API', completed: true },
  { id: 3, title: 'Ship release', completed: false },
];

const completedCount = tasks.filter((t) => t.completed).length;
console.log(\`CodeNova TypeScript Runner — \${completedCount}/\${tasks.length} tasks done\`);
for (const task of tasks) {
  console.log(\`[\${task.completed ? 'x' : ' '}] #\${task.id}: \${task.title}\`);
}
`,
  },
  {
    id: 'java',
    name: 'Java',
    shortName: 'JAVA',
    category: 'popular',
    extension: 'java',
    defaultFileName: 'Main.java',
    monacoLanguage: 'java',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed OpenJDK compilation & JVM execution via Judge0 CE',
    supportsMultiFile: true,
    versions: [
      { id: 91, label: 'Java JDK 17.0.6' },
      { id: 62, label: 'Java OpenJDK 13.0.1' },
    ],
    defaultVersionId: 91,
    description: 'Mature, strongly typed object-oriented language running on the JVM for enterprise backends and distributed systems.',
    useCases: ['Enterprise Services', 'Android', 'Microservices', 'Algorithms'],
    accentColor: '#EA580C',
    docsUrl: 'https://docs.oracle.com/en/java/',
    starterCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> values = Arrays.asList(3, 7, 11, 19, 23);
        int sum = values.stream().mapToInt(Integer::intValue).sum();
        System.out.println("CodeNova Java Workspace");
        System.out.println("Primes: " + values);
        System.out.println("Total sum: " + sum);
    }
}
`,
  },
  {
    id: 'c',
    name: 'C',
    shortName: 'C',
    category: 'popular',
    extension: 'c',
    defaultFileName: 'main.c',
    monacoLanguage: 'c',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed GCC / Clang native compilation via Judge0 CE (multi-file supported)',
    supportsMultiFile: true,
    versions: [
      { id: 103, label: 'C (GCC 14.1.0)' },
      { id: 110, label: 'C (Clang 19.1.7)' },
      { id: 104, label: 'C (Clang 18.1.8)' },
      { id: 50, label: 'C (GCC 9.2.0)' },
    ],
    defaultVersionId: 103,
    description: 'Foundational systems language offering deterministic performance, direct memory control, and tiny binary footprints.',
    useCases: ['Operating Systems', 'Embedded Firmware', 'Compilers', 'High-Speed Libraries'],
    accentColor: '#64748B',
    docsUrl: 'https://en.cppreference.com/w/c',
    starterCode: `#include <stdio.h>

long long factorial(int n) {
    long long res = 1;
    for (int i = 2; i <= n; i++) {
        res *= i;
    }
    return res;
}

int main(void) {
    printf("CodeNova C Compiler (GCC 14)\\n");
    for (int i = 1; i <= 8; i++) {
        printf("%d! = %lld\\n", i, factorial(i));
    }
    return 0;
}
`,
  },
  {
    id: 'cpp',
    name: 'C++',
    shortName: 'C++',
    category: 'popular',
    extension: 'cpp',
    defaultFileName: 'main.cpp',
    monacoLanguage: 'cpp',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed G++ / Clang++ compilation via Judge0 CE (multi-file supported)',
    supportsMultiFile: true,
    versions: [
      { id: 105, label: 'C++ (GCC 14.1.0)' },
      { id: 54, label: 'C++ (GCC 9.2.0)' },
      { id: 76, label: 'C++ (Clang 7.0.1)' },
    ],
    defaultVersionId: 105,
    description: 'High-performance systems and competitive programming language combining zero-cost abstractions with rich STL containers.',
    useCases: ['Game Engines', 'Competitive Programming', 'Trading Systems', 'Systems'],
    accentColor: '#0284C7',
    docsUrl: 'https://en.cppreference.com/w/',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    std::vector<int> nums = {42, 7, 19, 3, 25, 11};
    std::sort(nums.begin(), nums.end());

    std::cout << "CodeNova C++ Workspace\\nSorted values: ";
    for (size_t i = 0; i < nums.size(); ++i) {
        std::cout << nums[i] << (i + 1 < nums.size() ? ", " : "\\n");
    }
    return 0;
}
`,
  },
  {
    id: 'csharp',
    name: 'C#',
    shortName: 'C#',
    category: 'popular',
    extension: 'cs',
    defaultFileName: 'Program.cs',
    monacoLanguage: 'csharp',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Mono C# execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 51, label: 'C# (Mono 6.6.0.161)' }],
    defaultVersionId: 51,
    description: 'Modern object-oriented language built for .NET cloud backends, desktop applications, and Unity game development.',
    useCases: ['.NET Backends', 'Unity Games', 'Enterprise Apps', 'APIs'],
    accentColor: '#7C3AED',
    docsUrl: 'https://learn.microsoft.com/en-us/dotnet/csharp/',
    starterCode: `using System;
using System.Linq;

public class Program
{
    public static void Main()
    {
        int[] scores = { 84, 92, 78, 95, 88 };
        Console.WriteLine("CodeNova C# Runner");
        Console.WriteLine($"Count: {scores.Length} | Average: {scores.Average():F2} | Max: {scores.Max()}");
    }
}
`,
  },
  {
    id: 'php',
    name: 'PHP',
    shortName: 'PHP',
    category: 'popular',
    extension: 'php',
    defaultFileName: 'index.php',
    monacoLanguage: 'php',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed PHP execution via Judge0 CE (multi-file supported)',
    supportsMultiFile: true,
    versions: [
      { id: 98, label: 'PHP 8.3.11' },
      { id: 68, label: 'PHP 7.4.1' },
    ],
    defaultVersionId: 98,
    description: 'Server-side web scripting language powering millions of dynamic sites, Laravel backends, and CMS platforms.',
    useCases: ['Web Backends', 'Laravel', 'REST APIs', 'Scripting'],
    accentColor: '#6366F1',
    docsUrl: 'https://www.php.net/docs.php',
    starterCode: `<?php
$frameworks = ['Laravel', 'Symfony', 'Slim'];
echo "CodeNova PHP " . phpversion() . PHP_EOL;
foreach ($frameworks as $idx => $name) {
    echo ($idx + 1) . ". " . $name . PHP_EOL;
}
`,
  },
  {
    id: 'ruby',
    name: 'Ruby',
    shortName: 'RB',
    category: 'popular',
    extension: 'rb',
    defaultFileName: 'main.rb',
    monacoLanguage: 'ruby',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Ruby execution via Judge0 CE (multi-file supported)',
    supportsMultiFile: true,
    versions: [{ id: 72, label: 'Ruby 2.7.0' }],
    defaultVersionId: 72,
    description: 'Developer-friendly dynamic language designed for clarity, productivity, and rapid web application delivery.',
    useCases: ['Ruby on Rails', 'DevOps Scripts', 'Web APIs', 'Prototyping'],
    accentColor: '#DC2626',
    docsUrl: 'https://www.ruby-lang.org/en/documentation/',
    starterCode: `languages = %w[Ruby Python Go Rust]
puts "CodeNova Ruby Workspace"
languages.each_with_index do |lang, i|
  puts "#{i + 1}. #{lang.upcase}"
end
`,
  },
  {
    id: 'go',
    name: 'Go',
    shortName: 'GO',
    category: 'popular',
    extension: 'go',
    defaultFileName: 'main.go',
    monacoLanguage: 'go',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Go native compilation via Judge0 CE (multi-file supported)',
    supportsMultiFile: true,
    versions: [
      { id: 107, label: 'Go 1.23.5' },
      { id: 106, label: 'Go 1.22.0' },
      { id: 95, label: 'Go 1.18.5' },
      { id: 60, label: 'Go 1.13.5' },
    ],
    defaultVersionId: 107,
    description: 'Statically typed, compiled language engineered for fast builds, simple concurrency, and resilient cloud infrastructure.',
    useCases: ['Cloud Services', 'CLI Tools', 'Microservices', 'Networking'],
    accentColor: '#06B6D4',
    docsUrl: 'https://go.dev/doc/',
    starterCode: `package main

import (
	"fmt"
	"strings"
)

func main() {
	services := []string{"compiler", "sandbox", "storage", "assistant"}
	fmt.Println("CodeNova Go Runtime")
	fmt.Println("Active modules:", strings.Join(services, ", "))
}
`,
  },
  {
    id: 'rust',
    name: 'Rust',
    shortName: 'RS',
    category: 'popular',
    extension: 'rs',
    defaultFileName: 'main.rs',
    monacoLanguage: 'rust',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed rustc compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [
      { id: 108, label: 'Rust 1.85.0' },
      { id: 73, label: 'Rust 1.40.0' },
    ],
    defaultVersionId: 108,
    description: 'Memory-safe systems language delivering C-class performance without a garbage collector through ownership checks.',
    useCases: ['Systems Programming', 'WebAssembly', 'CLI Utilities', 'High-Throughput Services'],
    accentColor: '#F97316',
    docsUrl: 'https://doc.rust-lang.org/book/',
    starterCode: `fn main() {
    let numbers = [2, 4, 6, 8, 10];
    let squares: Vec<i32> = numbers.iter().map(|n| n * n).collect();
    println!("CodeNova Rust Compiler");
    println!("Squares: {:?}", squares);
}
`,
  },
  {
    id: 'kotlin',
    name: 'Kotlin',
    shortName: 'KT',
    category: 'popular',
    extension: 'kt',
    defaultFileName: 'Main.kt',
    monacoLanguage: 'kotlin',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Kotlin JVM compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [
      { id: 111, label: 'Kotlin 2.1.10' },
      { id: 78, label: 'Kotlin 1.3.70' },
    ],
    defaultVersionId: 111,
    description: 'Concise, null-safe language fully interoperable with Java and the primary language for modern Android apps.',
    useCases: ['Android Apps', 'JVM Backends', 'Multiplatform', 'DSLs'],
    accentColor: '#8B5CF6',
    docsUrl: 'https://kotlinlang.org/docs/home.html',
    starterCode: `data class Language(val name: String, val year: Int)

fun main() {
    val stack = listOf(Language("Kotlin", 2011), Language("Rust", 2015), Language("Go", 2009))
    println("CodeNova Kotlin Workspace")
    stack.sortedBy { it.year }.forEach { println("\${it.name} (\${it.year})") }
}
`,
  },
  {
    id: 'swift',
    name: 'Swift',
    shortName: 'SW',
    category: 'popular',
    extension: 'swift',
    defaultFileName: 'main.swift',
    monacoLanguage: 'swift',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Swift compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 83, label: 'Swift 5.2.3' }],
    defaultVersionId: 83,
    description: 'Fast, expressive, type-safe language created for Apple platforms and high-performance server workloads.',
    useCases: ['iOS & macOS', 'Server-Side Swift', 'Systems', 'Algorithms'],
    accentColor: '#F97316',
    docsUrl: 'https://www.swift.org/documentation/',
    starterCode: `let values = [10, 20, 30, 40, 50]
let doubled = values.map { $0 * 2 }
print("CodeNova Swift Runner")
print("Doubled:", doubled)
`,
  },
  {
    id: 'dart',
    name: 'Dart',
    shortName: 'DART',
    category: 'popular',
    extension: 'dart',
    defaultFileName: 'main.dart',
    monacoLanguage: 'dart',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Dart VM execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 90, label: 'Dart 2.19.2' }],
    defaultVersionId: 90,
    description: 'Client-optimized language behind Flutter for building fast cross-platform mobile, desktop, and web UIs.',
    useCases: ['Flutter Mobile', 'Cross-Platform UI', 'CLI Tools', 'Web'],
    accentColor: '#0EA5E9',
    docsUrl: 'https://dart.dev/guides',
    starterCode: `void main() {
  final items = ['Mobile', 'Web', 'Desktop'];
  print('CodeNova Dart Runtime');
  for (final target in items) {
    print('- Build target: $target');
  }
}
`,
  },
  {
    id: 'r',
    name: 'R',
    shortName: 'R',
    category: 'popular',
    extension: 'r',
    defaultFileName: 'script.r',
    monacoLanguage: 'r',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed R script execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [
      { id: 99, label: 'R 4.4.1' },
      { id: 80, label: 'R 4.0.0' },
    ],
    defaultVersionId: 99,
    description: 'Statistical computing and data analysis environment favored by researchers, biostatisticians, and analysts.',
    useCases: ['Statistics', 'Data Analysis', 'Bioinformatics', 'Modeling'],
    accentColor: '#2563EB',
    docsUrl: 'https://www.r-project.org/other-docs.html',
    starterCode: `values <- c(12.4, 15.8, 19.2, 22.1, 17.5)
cat("CodeNova R Statistical Runner\\n")
cat("Mean:", mean(values), "\\n")
cat("Std Dev:", round(sd(values), 3), "\\n")
`,
  },
  {
    id: 'scala',
    name: 'Scala',
    shortName: 'SC',
    category: 'popular',
    extension: 'scala',
    defaultFileName: 'Main.scala',
    monacoLanguage: 'scala',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Scala JVM execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [
      { id: 112, label: 'Scala 3.4.2' },
      { id: 81, label: 'Scala 2.13.2' },
    ],
    defaultVersionId: 112,
    description: 'Functional and object-oriented JVM language used extensively in Apache Spark data pipelines and distributed services.',
    useCases: ['Big Data / Spark', 'Functional JVM', 'Distributed Systems'],
    accentColor: '#EF4444',
    docsUrl: 'https://docs.scala-lang.org/',
    starterCode: `@main def run(): Unit =
  val nums = List(1, 2, 3, 4, 5)
  println("CodeNova Scala 3 Runner")
  println(s"Cubes: \${nums.map(n => n * n * n).mkString(", ")}")
`,
  },
  {
    id: 'perl',
    name: 'Perl',
    shortName: 'PL',
    category: 'popular',
    extension: 'pl',
    defaultFileName: 'script.pl',
    monacoLanguage: 'perl',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Perl execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 85, label: 'Perl 5.28.1' }],
    defaultVersionId: 85,
    description: 'Battle-tested text processing and system administration scripting language with first-class regular expressions.',
    useCases: ['Text Parsing', 'Regex Pipelines', 'System Admin'],
    accentColor: '#0284C7',
    docsUrl: 'https://perldoc.perl.org/',
    starterCode: `use strict;
use warnings;

my @words = ("CodeNova", "Perl", "Execution");
print join(" | ", @words) . "\\n";
`,
  },
  {
    id: 'lua',
    name: 'Lua',
    shortName: 'LUA',
    category: 'popular',
    extension: 'lua',
    defaultFileName: 'main.lua',
    monacoLanguage: 'lua',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Lua execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 64, label: 'Lua 5.3.5' }],
    defaultVersionId: 64,
    description: 'Lightweight, embeddable scripting language popular in game engines, Neovim plugins, and Redis/Nginx extensions.',
    useCases: ['Game Scripting', 'Embedded Extensions', 'Config Plugins'],
    accentColor: '#3B82F6',
    docsUrl: 'https://www.lua.org/docs.html',
    starterCode: `local items = { 10, 20, 30, 40 }
local sum = 0
for _, v in ipairs(items) do
  sum = sum + v
end
print("CodeNova Lua Runner | Sum = " .. sum)
`,
  },
  {
    id: 'haskell',
    name: 'Haskell',
    shortName: 'HS',
    category: 'popular',
    extension: 'hs',
    defaultFileName: 'Main.hs',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed GHC compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 61, label: 'Haskell (GHC 8.8.1)' }],
    defaultVersionId: 61,
    description: 'Purely functional, statically typed language with lazy evaluation and strong algebraic type safety.',
    useCases: ['Compilers', 'Formal Verification', 'Functional Programming'],
    accentColor: '#8B5CF6',
    docsUrl: 'https://www.haskell.org/documentation/',
    starterCode: `main :: IO ()
main = do
  putStrLn "CodeNova Haskell Compiler"
  let evens = [x * 2 | x <- [1..6]]
  putStrLn ("Doubles: " ++ show evens)
`,
  },
  {
    id: 'elixir',
    name: 'Elixir',
    shortName: 'EX',
    category: 'popular',
    extension: 'exs',
    defaultFileName: 'main.exs',
    monacoLanguage: 'elixir',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Elixir BEAM execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 57, label: 'Elixir 1.9.4' }],
    defaultVersionId: 57,
    description: 'Functional, concurrent language built on the Erlang VM (BEAM) for fault-tolerant real-time web systems.',
    useCases: ['Real-Time Phoenix Apps', 'Fault-Tolerant Services', 'Concurrency'],
    accentColor: '#9333EA',
    docsUrl: 'https://hexdocs.pm/elixir/',
    starterCode: `nums = 1..6
squares = Enum.map(nums, fn x -> x * x end)
IO.puts("CodeNova Elixir Runner")
IO.inspect(squares, label: "Squares")
`,
  },
  {
    id: 'clojure',
    name: 'Clojure',
    shortName: 'CLJ',
    category: 'popular',
    extension: 'clj',
    defaultFileName: 'main.clj',
    monacoLanguage: 'clojure',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Clojure JVM execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 86, label: 'Clojure 1.10.1' }],
    defaultVersionId: 86,
    description: 'Modern Lisp dialect on the JVM emphasizing immutable data structures and interactive REPL-driven design.',
    useCases: ['Functional Backends', 'Data Pipelines', 'Immutable Systems'],
    accentColor: '#16A34A',
    docsUrl: 'https://clojure.org/reference/documentation',
    starterCode: `(println "CodeNova Clojure Runner")
(let [nums (range 1 7)]
  (println "Sum:" (reduce + nums)))
`,
  },
  {
    id: 'julia',
    name: 'Julia',
    shortName: 'JL',
    category: 'popular',
    extension: 'jl',
    defaultFileName: 'main.jl',
    monacoLanguage: 'julia',
    executionMode: 'unavailable',
    availabilityNote: 'Not provided by Judge0 CE — requires a dedicated Julia execution worker to run.',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'High-performance numerical and scientific computing language combining dynamic syntax with LLVM JIT speed.',
    useCases: ['Scientific Computing', 'Numerical Analysis', 'Machine Learning'],
    accentColor: '#9333EA',
    docsUrl: 'https://docs.julialang.org/',
    starterCode: `# Julia execution requires a custom Julia sandbox worker (not included in Judge0 CE).
function greet(name::String)
    println("Hello from Julia, ", name)
end

greet("CodeNova")
`,
  },

  // =========================================================================
  // B. WEB DEVELOPMENT
  // =========================================================================
  {
    id: 'web-playground',
    name: 'HTML / CSS / JS',
    shortName: 'WEB',
    category: 'web',
    extension: 'html',
    defaultFileName: 'index.html',
    monacoLanguage: 'html',
    executionMode: 'web-preview',
    availabilityNote: 'Live isolated browser iframe preview with responsive viewport & console capture',
    supportsMultiFile: true,
    versions: [{ id: 0, label: 'Browser Sandbox (HTML5 + ES2023)' }],
    defaultVersionId: 0,
    description: 'Complete interactive front-end playground supporting multi-file HTML, CSS, and JavaScript with live preview.',
    useCases: ['Landing Pages', 'UI Prototypes', 'Interactive Components', 'Canvas'],
    accentColor: '#EA580C',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web',
    starterCode: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CodeNova Web Playground</title>
</head>
<body>
  <main class="card">
    <p class="eyebrow">CodeNova Web Playground</p>
    <h1>Interactive HTML, CSS &amp; JS</h1>
    <p class="subtitle">Edit index.html, style.css, or script.js and click Run to refresh the isolated live preview.</p>
    <div class="counter-row">
      <button id="decBtn">-</button>
      <span id="countValue">0</span>
      <button id="incBtn">+</button>
    </div>
  </main>
</body>
</html>
`,
  },
  {
    id: 'html',
    name: 'HTML',
    shortName: 'HTML',
    category: 'web',
    extension: 'html',
    defaultFileName: 'index.html',
    monacoLanguage: 'html',
    executionMode: 'web-preview',
    availabilityNote: 'Live isolated browser preview',
    supportsMultiFile: true,
    versions: [{ id: 0, label: 'HTML5 Living Standard' }],
    defaultVersionId: 0,
    description: 'Semantic markup language that structures documents, layouts, forms, and interactive web applications.',
    useCases: ['Web Structure', 'Accessible Documents', 'Templates'],
    accentColor: '#EA580C',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML',
    starterCode: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: system-ui, sans-serif; padding: 2rem; background: #0f172a; color: #f8fafc; }
    h1 { color: #60a5fa; }
  </style>
</head>
<body>
  <h1>Hello from CodeNova HTML5</h1>
  <p>Edit this document and click Run to preview changes instantaneously.</p>
</body>
</html>
`,
  },
  {
    id: 'css',
    name: 'CSS',
    shortName: 'CSS',
    category: 'web',
    extension: 'css',
    defaultFileName: 'style.css',
    monacoLanguage: 'css',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting (use HTML / CSS / JS Playground for live preview)',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Style sheet language controlling responsive grid layouts, typography, themes, and animations on the web.',
    useCases: ['Design Systems', 'Responsive Layouts', 'Animations'],
    accentColor: '#2563EB',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS',
    starterCode: `:root {
  --surface: #0f172a;
  --accent: #3b82f6;
}

.layout-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.5rem;
}
`,
  },
  {
    id: 'jsx',
    name: 'JSX',
    shortName: 'JSX',
    category: 'web',
    extension: 'jsx',
    defaultFileName: 'App.jsx',
    monacoLanguage: 'javascript',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting (requires a JSX bundler/transpiler runtime to execute)',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'JavaScript XML syntax extension used with React and modern component frameworks.',
    useCases: ['React Components', 'Declarative UI'],
    accentColor: '#06B6D4',
    docsUrl: 'https://react.dev/learn/writing-markup-with-jsx',
    starterCode: `export function Greeting({ name = 'Developer' }) {
  return (
    <section>
      <h1>Welcome to CodeNova, {name}</h1>
    </section>
  );
}
`,
  },
  {
    id: 'tsx',
    name: 'TSX',
    shortName: 'TSX',
    category: 'web',
    extension: 'tsx',
    defaultFileName: 'App.tsx',
    monacoLanguage: 'typescript',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting (requires a TSX bundler/transpiler runtime to execute)',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'TypeScript with JSX syntax for strongly typed React applications and component libraries.',
    useCases: ['Type-Safe React UI', 'Design Systems'],
    accentColor: '#2563EB',
    docsUrl: 'https://www.typescriptlang.org/docs/handbook/jsx.html',
    starterCode: `interface BadgeProps {
  label: string;
}

export function StatusLabel({ label }: BadgeProps) {
  return <span>{label}</span>;
}
`,
  },
  {
    id: 'scss',
    name: 'SCSS',
    shortName: 'SCSS',
    category: 'web',
    extension: 'scss',
    defaultFileName: 'styles.scss',
    monacoLanguage: 'scss',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting (Sass compiler not configured in execution worker)',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'CSS preprocessor syntax adding variables, nesting, mixins, and modular stylesheets.',
    useCases: ['Component Libraries', 'Design Tokens'],
    accentColor: '#EC4899',
    docsUrl: 'https://sass-lang.com/documentation/',
    starterCode: `$accent: #3b82f6;

.card {
  border: 1px solid rgba(148, 163, 184, 0.2);
  &:hover {
    border-color: $accent;
  }
}
`,
  },
  {
    id: 'sass',
    name: 'Sass',
    shortName: 'SASS',
    category: 'web',
    extension: 'sass',
    defaultFileName: 'styles.sass',
    monacoLanguage: 'scss',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting (Sass compiler not configured in execution worker)',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Indented syntax stylesheet preprocessor for concise, modular CSS authoring.',
    useCases: ['Modular Stylesheets', 'Theming'],
    accentColor: '#DB2777',
    docsUrl: 'https://sass-lang.com/documentation/syntax',
    starterCode: `$surface: #0f172a

.panel
  background: $surface
  padding: 1rem
`,
  },
  {
    id: 'less',
    name: 'Less',
    shortName: 'LESS',
    category: 'web',
    extension: 'less',
    defaultFileName: 'styles.less',
    monacoLanguage: 'less',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting (Less compiler not configured in execution worker)',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Backwards-compatible CSS language extension featuring variables, operations, and mixins.',
    useCases: ['Legacy & Enterprise CSS', 'Theming'],
    accentColor: '#1D4ED8',
    docsUrl: 'https://lesscss.org/',
    starterCode: `@primary: #2563eb;

.button {
  background-color: @primary;
  color: #ffffff;
}
`,
  },
  {
    id: 'json',
    name: 'JSON',
    shortName: 'JSON',
    category: 'web',
    extension: 'json',
    defaultFileName: 'config.json',
    monacoLanguage: 'json',
    executionMode: 'editor-only',
    availabilityNote: 'Editor with live schema & syntax validation',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Lightweight structured data interchange format used across REST APIs, configuration files, and storage.',
    useCases: ['API Payloads', 'Configuration', 'Schemas'],
    accentColor: '#10B981',
    docsUrl: 'https://www.json.org/',
    starterCode: `{
  "workspace": "CodeNova",
  "version": "1.0.0",
  "features": ["multi-file", "sandbox-execution", "web-playground"]
}
`,
  },
  {
    id: 'xml',
    name: 'XML',
    shortName: 'XML',
    category: 'web',
    extension: 'xml',
    defaultFileName: 'manifest.xml',
    monacoLanguage: 'xml',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Extensible hierarchical markup format used in configuration manifests, SVG, and enterprise integrations.',
    useCases: ['Manifests', 'SOAP/Enterprise Feeds', 'SVG'],
    accentColor: '#F59E0B',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/XML',
    starterCode: `<?xml version="1.0" encoding="UTF-8"?>
<project name="CodeNova">
  <module name="compiler" enabled="true" />
</project>
`,
  },
  {
    id: 'wasm',
    name: 'WebAssembly (WAT)',
    shortName: 'WASM',
    category: 'web',
    extension: 'wat',
    defaultFileName: 'module.wat',
    monacoLanguage: 'plaintext',
    executionMode: 'unavailable',
    availabilityNote: 'WAT-to-WASM assembler not configured in Judge0 CE (compile Rust or C instead).',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Portable low-level binary instruction format enabling near-native code execution inside browsers.',
    useCases: ['Browser Compute', 'Audio/Video Codecs', 'Sandboxed Plugins'],
    accentColor: '#6366F1',
    docsUrl: 'https://webassembly.org/docs/',
    starterCode: `(module
  (func (export "add") (param i32 i32) (result i32)
    local.get 0
    local.get 1
    i32.add)
)
`,
  },

  // =========================================================================
  // C. SYSTEMS, SCRIPTING & CLASSIC LANGUAGES
  // =========================================================================
  {
    id: 'bash',
    name: 'Bash',
    shortName: 'SH',
    category: 'scripting',
    extension: 'sh',
    defaultFileName: 'script.sh',
    monacoLanguage: 'shell',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed GNU Bash 5.0 execution via Judge0 CE',
    supportsMultiFile: true,
    versions: [{ id: 46, label: 'Bash 5.0.0' }],
    defaultVersionId: 46,
    description: 'Standard Unix command shell and scripting language for automation, pipelines, and CI/CD tasks.',
    useCases: ['DevOps Automation', 'Build Pipelines', 'System Utilities'],
    accentColor: '#10B981',
    docsUrl: 'https://www.gnu.org/software/bash/manual/',
    starterCode: `#!/bin/bash
echo "CodeNova Bash Sandbox"
for i in 1 2 3 4 5; do
  echo "Step $i complete"
done
`,
  },
  {
    id: 'shell',
    name: 'Shell (POSIX)',
    shortName: 'SH',
    category: 'scripting',
    extension: 'sh',
    defaultFileName: 'run.sh',
    monacoLanguage: 'shell',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Shell execution via Judge0 CE (Bash 5.0)',
    supportsMultiFile: true,
    versions: [{ id: 46, label: 'Shell (Bash 5.0.0)' }],
    defaultVersionId: 46,
    description: 'Portable command-line shell scripting for Linux and Unix server environments.',
    useCases: ['Container Entrypoints', 'Unix Scripting'],
    accentColor: '#14B8A6',
    docsUrl: 'https://pubs.opengroup.org/onlinepubs/9699919799/utilities/V3_chap02.html',
    starterCode: `#!/bin/sh
NAME="CodeNova"
printf "Running POSIX shell script on %s\\n" "$NAME"
`,
  },
  {
    id: 'powershell',
    name: 'PowerShell',
    shortName: 'PS1',
    category: 'scripting',
    extension: 'ps1',
    defaultFileName: 'script.ps1',
    monacoLanguage: 'powershell',
    executionMode: 'unavailable',
    availabilityNote: 'PowerShell Core runtime is not included in Judge0 CE.',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Cross-platform task automation shell and configuration framework built on .NET objects.',
    useCases: ['Windows Administration', 'Azure Automation', 'DevOps'],
    accentColor: '#2563EB',
    docsUrl: 'https://learn.microsoft.com/en-us/powershell/',
    starterCode: `# PowerShell execution requires a custom pwsh runner (unavailable in Judge0 CE).
$items = @("Build", "Test", "Deploy")
$items | ForEach-Object { Write-Output "Stage: $_" }
`,
  },
  {
    id: 'assembly',
    name: 'Assembly (NASM)',
    shortName: 'ASM',
    category: 'scripting',
    extension: 'asm',
    defaultFileName: 'main.asm',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed x86-64 NASM assembler & linker via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 45, label: 'Assembly (NASM 2.14.02)' }],
    defaultVersionId: 45,
    description: 'Low-level x86-64 machine assembly using Netwide Assembler (NASM) syntax on Linux.',
    useCases: ['Computer Architecture', 'OS Bootloaders', 'Low-Level Optimization'],
    accentColor: '#64748B',
    docsUrl: 'https://www.nasm.us/docs.php',
    starterCode: `section .data
    msg db "Hello from NASM x86-64 on CodeNova!", 10
    len equ $ - msg

section .text
    global _start

_start:
    mov rax, 1
    mov rdi, 1
    mov rsi, msg
    mov rdx, len
    syscall

    mov rax, 60
    xor rdi, rdi
    syscall
`,
  },
  {
    id: 'objc',
    name: 'Objective-C',
    shortName: 'OBJC',
    category: 'scripting',
    extension: 'm',
    defaultFileName: 'main.m',
    monacoLanguage: 'objective-c',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Objective-C (Clang) execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 79, label: 'Objective-C (Clang 7.0.1)' }],
    defaultVersionId: 79,
    description: 'Object-oriented superset of C with dynamic messaging historically powering macOS and iOS frameworks.',
    useCases: ['Apple Legacy Frameworks', 'Systems', 'Runtime Studies'],
    accentColor: '#0EA5E9',
    docsUrl: 'https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/ProgrammingWithObjectiveC/',
    starterCode: `#import <Foundation/Foundation.h>

int main(int argc, const char * argv[]) {
    @autoreleasepool {
        NSLog(@"Hello from Objective-C on CodeNova!");
    }
    return 0;
}
`,
  },
  {
    id: 'fortran',
    name: 'Fortran',
    shortName: 'F90',
    category: 'scripting',
    extension: 'f90',
    defaultFileName: 'main.f90',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed GFortran 9.2 compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 59, label: 'Fortran (GFortran 9.2.0)' }],
    defaultVersionId: 59,
    description: 'High-performance numerical computing language used in physics simulations, climate modeling, and HPC.',
    useCases: ['High-Performance Computing', 'Climate Models', 'Physics'],
    accentColor: '#7C3AED',
    docsUrl: 'https://fortran-lang.org/learn/',
    starterCode: `program codenova_demo
  implicit none
  integer :: i
  print *, "CodeNova Fortran Compiler"
  do i = 1, 5
    print '(A, I2, A, I3)', "Square of ", i, " is ", i * i
  end do
end program codenova_demo
`,
  },
  {
    id: 'cobol',
    name: 'COBOL',
    shortName: 'CBL',
    category: 'scripting',
    extension: 'cob',
    defaultFileName: 'main.cob',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed GnuCOBOL 2.2 compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 77, label: 'COBOL (GnuCOBOL 2.2)' }],
    defaultVersionId: 77,
    description: 'Structured business-oriented language powering mission-critical financial ledgers and enterprise mainframes.',
    useCases: ['Financial Systems', 'Enterprise Batch Jobs'],
    accentColor: '#475569',
    docsUrl: 'https://gnucobol.sourceforge.io/',
    starterCode: `       IDENTIFICATION DIVISION.
       PROGRAM-ID. CODENOVA.
       PROCEDURE DIVISION.
           DISPLAY "Hello from GnuCOBOL on CodeNova!".
           STOP RUN.
`,
  },
  {
    id: 'pascal',
    name: 'Pascal',
    shortName: 'PAS',
    category: 'scripting',
    extension: 'pas',
    defaultFileName: 'main.pas',
    monacoLanguage: 'pascal',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Free Pascal (FPC 3.0.4) compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 67, label: 'Pascal (FPC 3.0.4)' }],
    defaultVersionId: 67,
    description: 'Clean, strongly typed structured language celebrated for clear syntax and computer science education.',
    useCases: ['Structured Programming', 'Algorithms', 'Delphi/Lazarus'],
    accentColor: '#0284C7',
    docsUrl: 'https://www.freepascal.org/docs.html',
    starterCode: `program CodeNovaDemo;
var
  i: integer;
begin
  writeln('CodeNova Free Pascal Compiler');
  for i := 1 to 5 do
    writeln('Value: ', i * 10);
end.
`,
  },
  {
    id: 'prolog',
    name: 'Prolog',
    shortName: 'PRO',
    category: 'scripting',
    extension: 'pl',
    defaultFileName: 'main.pl',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed GNU Prolog 1.4.5 execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 69, label: 'Prolog (GNU Prolog 1.4.5)' }],
    defaultVersionId: 69,
    description: 'Declarative logic programming language focused on symbolic reasoning, knowledge graphs, and constraint solving.',
    useCases: ['Logic Puzzles', 'Expert Systems', 'Symbolic AI'],
    accentColor: '#EA580C',
    docsUrl: 'http://www.gprolog.org/manual/gprolog.html',
    starterCode: `:- initialization(main).

parent(alice, bob).
parent(bob, charlie).
grandparent(X, Z) :- parent(X, Y), parent(Y, Z).

main :-
    grandparent(alice, Who),
    write('Grandchild of Alice: '), write(Who), nl,
    halt.
`,
  },
  {
    id: 'erlang',
    name: 'Erlang',
    shortName: 'ERL',
    category: 'scripting',
    extension: 'erl',
    defaultFileName: 'main.erl',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Erlang/OTP 22.2 execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 58, label: 'Erlang (OTP 22.2)' }],
    defaultVersionId: 58,
    description: 'Actor-model concurrent language designed for telecom-grade uptime, messaging brokers, and distributed clusters.',
    useCases: ['Messaging Systems', 'Telecom', 'High-Availability Backends'],
    accentColor: '#B91C1C',
    docsUrl: 'https://www.erlang.org/docs',
    starterCode: `main(_) ->
    io:format("CodeNova Erlang/OTP Runner~n"),
    List = [1, 2, 3, 4, 5],
    Sum = lists:sum(List),
    io:format("Sum: ~p~n", [Sum]).
`,
  },
  {
    id: 'ocaml',
    name: 'OCaml',
    shortName: 'ML',
    category: 'scripting',
    extension: 'ml',
    defaultFileName: 'main.ml',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed OCaml 4.09 compilation via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 65, label: 'OCaml 4.09.0' }],
    defaultVersionId: 65,
    description: 'Industrial-strength functional language with type inference, pattern matching, and native compilation.',
    useCases: ['Compilers', 'Static Analysis', 'Quantitative Finance'],
    accentColor: '#F59E0B',
    docsUrl: 'https://ocaml.org/docs',
    starterCode: `let nums = [1; 2; 3; 4; 5]
let total = List.fold_left ( + ) 0 nums
let () = Printf.printf "CodeNova OCaml Runner | Total = %d\\n" total
`,
  },
  {
    id: 'fsharp',
    name: 'F#',
    shortName: 'F#',
    category: 'scripting',
    extension: 'fs',
    defaultFileName: 'Program.fs',
    monacoLanguage: 'fsharp',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed F# (.NET Core SDK 3.1) execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 87, label: 'F# (.NET Core SDK 3.1.202)' }],
    defaultVersionId: 87,
    description: 'Functional-first .NET language ideal for domain modeling, financial computation, and concise pipelines.',
    useCases: ['Domain Modeling', 'Data Pipelines', '.NET Services'],
    accentColor: '#0EA5E9',
    docsUrl: 'https://learn.microsoft.com/en-us/dotnet/fsharp/',
    starterCode: `let numbers = [1..5]
let sumOfSquares = numbers |> List.map (fun x -> x * x) |> List.sum
printfn "CodeNova F# Runner | Sum of squares: %d" sumOfSquares
`,
  },
  {
    id: 'groovy',
    name: 'Groovy',
    shortName: 'GRV',
    category: 'scripting',
    extension: 'groovy',
    defaultFileName: 'Main.groovy',
    monacoLanguage: 'plaintext',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed Apache Groovy 3.0 execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 88, label: 'Groovy 3.0.3' }],
    defaultVersionId: 88,
    description: 'Dynamic JVM scripting language widely used in Gradle builds, Jenkins pipelines, and DSLs.',
    useCases: ['Build Automation', 'Jenkins Pipelines', 'JVM Scripting'],
    accentColor: '#0284C7',
    docsUrl: 'https://groovy-lang.org/documentation.html',
    starterCode: `def tools = ['Gradle', 'Jenkins', 'Spock']
println "CodeNova Groovy Runner"
tools.eachWithIndex { item, idx -> println "\${idx + 1}. \$item" }
`,
  },
  {
    id: 'cmake',
    name: 'CMake',
    shortName: 'CMK',
    category: 'scripting',
    extension: 'cmake',
    defaultFileName: 'CMakeLists.txt',
    monacoLanguage: 'plaintext',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & build-configuration authoring (not standalone executable)',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Cross-platform build system generator for C, C++, and native software packages.',
    useCases: ['C/C++ Build Config', 'Cross-Platform Packaging'],
    accentColor: '#06B6D4',
    docsUrl: 'https://cmake.org/documentation/',
    starterCode: `cmake_minimum_required(VERSION 3.20)
project(CodeNovaApp LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)
add_executable(app main.cpp)
`,
  },
  {
    id: 'yaml',
    name: 'YAML',
    shortName: 'YML',
    category: 'scripting',
    extension: 'yaml',
    defaultFileName: 'pipeline.yaml',
    monacoLanguage: 'yaml',
    executionMode: 'editor-only',
    availabilityNote: 'Editor & syntax highlighting for configuration files',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Human-readable serialization language standard across Kubernetes, GitHub Actions, and cloud configs.',
    useCases: ['CI/CD Workflows', 'Kubernetes Manifests', 'Configuration'],
    accentColor: '#EF4444',
    docsUrl: 'https://yaml.org/spec/',
    starterCode: `name: CodeNova CI
on: [push]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Run test suite
        run: npm test
`,
  },
  {
    id: 'markdown',
    name: 'Markdown',
    shortName: 'MD',
    category: 'scripting',
    extension: 'md',
    defaultFileName: 'README.md',
    monacoLanguage: 'markdown',
    executionMode: 'web-preview',
    availabilityNote: 'Live rendered Markdown preview',
    supportsMultiFile: false,
    versions: [{ id: 0, label: 'GitHub Flavored Markdown' }],
    defaultVersionId: 0,
    description: 'Lightweight formatting language for technical documentation, READMEs, and architecture notes.',
    useCases: ['Documentation', 'READMEs', 'Technical Specs'],
    accentColor: '#64748B',
    docsUrl: 'https://www.markdownguide.org/',
    starterCode: `# CodeNova Documentation

Write technical notes with **clean formatting**, lists, and fenced code blocks.

- Fast multi-language compilation
- Multi-file workspace organization
- Live preview for HTML, CSS, JS, and Markdown
`,
  },

  // =========================================================================
  // D. DATABASE LANGUAGES
  // =========================================================================
  {
    id: 'sqlite',
    name: 'SQLite',
    shortName: 'SQL',
    category: 'database',
    extension: 'sql',
    defaultFileName: 'query.sql',
    monacoLanguage: 'sql',
    executionMode: 'judge0',
    availabilityNote: 'Sandboxed SQLite 3.27.2 execution via Judge0 CE',
    supportsMultiFile: false,
    versions: [{ id: 82, label: 'SQLite 3.27.2' }],
    defaultVersionId: 82,
    description: 'Self-contained, zero-configuration relational SQL database engine executing real tables and analytical queries.',
    useCases: ['SQL Queries', 'Schema Prototyping', 'Analytics', 'Embedded DB'],
    accentColor: '#0EA5E9',
    docsUrl: 'https://www.sqlite.org/docs.html',
    starterCode: `CREATE TABLE developers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  primary_lang TEXT NOT NULL,
  commits INTEGER NOT NULL
);

INSERT INTO developers (name, primary_lang, commits) VALUES
  ('Maya Lin', 'Rust', 184),
  ('Devon Brooks', 'Python', 241),
  ('Aarav Patel', 'TypeScript', 219),
  ('Sofia Alvarez', 'Go', 163);

SELECT name, primary_lang, commits
FROM developers
ORDER BY commits DESC;
`,
  },
  {
    id: 'sql',
    name: 'SQL (ANSI / SQLite)',
    shortName: 'SQL',
    category: 'database',
    extension: 'sql',
    defaultFileName: 'main.sql',
    monacoLanguage: 'sql',
    executionMode: 'judge0',
    availabilityNote: 'Executes standard SQL via Judge0 CE SQLite 3.27.2 engine',
    supportsMultiFile: false,
    versions: [{ id: 82, label: 'SQL (SQLite 3.27.2 Engine)' }],
    defaultVersionId: 82,
    description: 'Declarative query language for relational data modeling, joins, aggregations, and window queries.',
    useCases: ['Relational Queries', 'Reporting', 'Joins & Aggregations'],
    accentColor: '#3B82F6',
    docsUrl: 'https://www.sqlite.org/lang.html',
    starterCode: `CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  region TEXT,
  amount REAL
);

INSERT INTO orders (region, amount) VALUES
  ('North', 420.50),
  ('Europe', 890.00),
  ('North', 310.25),
  ('APAC', 640.00);

SELECT region, COUNT(*) AS order_count, ROUND(SUM(amount), 2) AS revenue
FROM orders
GROUP BY region
ORDER BY revenue DESC;
`,
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    shortName: 'PG',
    category: 'database',
    extension: 'sql',
    defaultFileName: 'schema.sql',
    monacoLanguage: 'pgsql',
    executionMode: 'unavailable',
    availabilityNote: 'Dedicated PostgreSQL engine is not bundled in Judge0 CE (use SQLite/SQL for live query execution).',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Advanced open-source object-relational database supporting JSONB, CTEs, and full-text indexing.',
    useCases: ['Production RDBMS', 'JSONB Analytics', 'Geospatial'],
    accentColor: '#2563EB',
    docsUrl: 'https://www.postgresql.org/docs/',
    starterCode: `-- PostgreSQL server execution requires a dedicated Postgres sandbox.
-- Switch to SQLite / SQL to run live queries immediately via Judge0 CE.
SELECT version();
`,
  },
  {
    id: 'mysql',
    name: 'MySQL',
    shortName: 'MYSQL',
    category: 'database',
    extension: 'sql',
    defaultFileName: 'schema.sql',
    monacoLanguage: 'mysql',
    executionMode: 'unavailable',
    availabilityNote: 'Dedicated MySQL server is not bundled in Judge0 CE (use SQLite/SQL for live query execution).',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Widely deployed open-source relational database management system for web applications.',
    useCases: ['Web Backends', 'E-Commerce', 'Transactional Systems'],
    accentColor: '#0284C7',
    docsUrl: 'https://dev.mysql.com/doc/',
    starterCode: `-- MySQL server execution requires a dedicated MySQL sandbox.
-- Switch to SQLite / SQL to run live queries immediately via Judge0 CE.
SHOW DATABASES;
`,
  },
  {
    id: 'plsql',
    name: 'PL/SQL',
    shortName: 'PLSQL',
    category: 'database',
    extension: 'sql',
    defaultFileName: 'procedure.sql',
    monacoLanguage: 'sql',
    executionMode: 'unavailable',
    availabilityNote: 'Oracle PL/SQL runtime is not available in Judge0 CE.',
    supportsMultiFile: false,
    versions: [],
    defaultVersionId: 0,
    description: 'Procedural extension to SQL used for stored procedures, triggers, and packages on Oracle Database.',
    useCases: ['Stored Procedures', 'Enterprise Oracle DB'],
    accentColor: '#DC2626',
    docsUrl: 'https://docs.oracle.com/en/database/oracle/oracle-database/',
    starterCode: `-- PL/SQL execution requires an Oracle Database runtime (unavailable in Judge0 CE).
BEGIN
  DBMS_OUTPUT.PUT_LINE('Hello from PL/SQL');
END;
/
`,
  },
];

export const LANGUAGE_MAP: Record<string, LanguageDefinition> = Object.fromEntries(
  LANGUAGE_REGISTRY.map((lang) => [lang.id, lang])
);

export function getLanguageById(id: string): LanguageDefinition {
  return LANGUAGE_MAP[id] || LANGUAGE_MAP.python;
}

export function getMonacoLanguageForFile(fileName: string, fallbackLanguageId: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const extMap: Record<string, string> = {
    py: 'python',
    js: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    html: 'html',
    htm: 'html',
    css: 'css',
    scss: 'scss',
    sass: 'scss',
    less: 'less',
    json: 'json',
    xml: 'xml',
    md: 'markdown',
    yaml: 'yaml',
    yml: 'yaml',
    java: 'java',
    c: 'c',
    h: 'c',
    cpp: 'cpp',
    cc: 'cpp',
    cxx: 'cpp',
    hpp: 'cpp',
    cs: 'csharp',
    php: 'php',
    rb: 'ruby',
    go: 'go',
    rs: 'rust',
    kt: 'kotlin',
    swift: 'swift',
    dart: 'dart',
    r: 'r',
    scala: 'scala',
    pl: 'perl',
    lua: 'lua',
    sql: 'sql',
    sh: 'shell',
    bash: 'shell',
    ps1: 'powershell',
    pas: 'pascal',
    fs: 'fsharp',
    m: 'objective-c',
    clj: 'clojure',
    exs: 'elixir',
    ex: 'elixir',
    jl: 'julia',
  };
  return extMap[ext] || getLanguageById(fallbackLanguageId).monacoLanguage || 'plaintext';
}
