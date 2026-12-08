const JS_FORBIDDEN_PATTERNS = [
  { pattern: /\brequire\s*\(\s*['"`](child_process|fs|fs\/promises|net|http|https|dgram|tls|cluster|worker_threads|vm|os|inspector|v8|module)['"`]\s*\)/i, label: 'restricted Node.js module import' },
  { pattern: /\bfrom\s+['"`](node:)?(child_process|fs|fs\/promises|net|http|https|dgram|tls|cluster|worker_threads|vm|os|inspector|v8|module)['"`]/i, label: 'restricted ES module import' },
  { pattern: /\bimport\s*\(\s*['"`]/i, label: 'dynamic import()' },
  { pattern: /\bprocess\s*\.\s*(env|exit|kill|binding|dlopen|mainModule)\b/i, label: 'restricted process access' },
  { pattern: /\bglobalThis\s*\.\s*process\b/i, label: 'restricted process access' },
  { pattern: /\b(child_process|worker_threads|execSync|spawnSync)\b/i, label: 'restricted system API' },
];

const PY_FORBIDDEN_PATTERNS = [
  { pattern: /(^|\n|;)\s*(import|from)\s+(os|subprocess|shutil|socket|http|urllib|requests|ctypes|importlib|multiprocessing|threading|pty|fcntl|pathlib|glob|tempfile|signal|resource|sysconfig|webbrowser)\b/i, label: 'restricted Python module import' },
  { pattern: /\b__import__\s*\(/i, label: 'dynamic __import__()' },
  { pattern: /\b(eval|exec|compile|open|breakpoint)\s*\(/i, label: 'restricted built-in call' },
  { pattern: /\bgetattr\s*\(\s*__builtins__/i, label: 'builtins introspection' },
];

export function scanCodeSecurity(language, code) {
  if (typeof code !== 'string') {
    return { safe: false, violations: ['Code must be a string'] };
  }

  if (Buffer.byteLength(code, 'utf8') > 50000) {
    return { safe: false, violations: ['Code exceeds 50KB maximum size limit'] };
  }

  const patterns = language === 'python' ? PY_FORBIDDEN_PATTERNS : JS_FORBIDDEN_PATTERNS;
  const violations = [];

  for (const rule of patterns) {
    if (rule.pattern.test(code)) {
      violations.push(rule.label);
    }
  }

  return {
    safe: violations.length === 0,
    violations: [...new Set(violations)],
  };
}
