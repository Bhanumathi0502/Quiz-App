const vm = require('vm');

async function executeSandboxedCode({ language, sourceCode, testCases = [] }) {
  const start = Date.now();

  // Optional external Judge0/Piston sandbox endpoint when configured
  if (process.env.PISTON_API_URL) {
    const results = [];
    let passedTests = 0;
    for (const tc of testCases) {
      const resp = await fetch(process.env.PISTON_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          version: '*',
          files: [{ content: sourceCode }],
          stdin: tc.input || '',
        }),
      });
      const data = await resp.json();
      const stdout = (data.run?.stdout || '').trim();
      const passed = stdout === String(tc.expectedOutput).trim();
      if (passed) passedTests += 1;
      results.push({
        input: tc.isHidden ? '[hidden]' : tc.input,
        expected: tc.isHidden ? '[hidden]' : tc.expectedOutput,
        actual: tc.isHidden ? (passed ? 'Passed' : 'Failed') : stdout,
        passed,
      });
    }
    return {
      passedTests,
      totalTests: testCases.length,
      executionTimeMs: Date.now() - start,
      results,
      stderr: '',
    };
  }

  if (language !== 'javascript') {
    return {
      passedTests: 0,
      totalTests: testCases.length,
      executionTimeMs: Date.now() - start,
      results: [],
      stderr: 'Python execution requires PISTON_API_URL to be configured. JavaScript runs locally in isolated VM.',
    };
  }

  const results = [];
  let passedTests = 0;
  let lastStderr = '';

  for (const tc of testCases) {
    let capturedOut = '';
    const context = vm.createContext({
      INPUT: tc.input || '',
      console: {
        log: (...args) => {
          capturedOut += `${args.map(String).join(' ')}\n`;
        },
      },
    });

    try {
      const wrapped = `
        "use strict";
        ${sourceCode}
        if (typeof solve === 'function') {
          const __out = solve(INPUT);
          if (__out !== undefined) console.log(__out);
        }
      `;
      const script = new vm.Script(wrapped);
      script.runInContext(context, { timeout: 1500 });
      const actual = capturedOut.trim();
      const expected = String(tc.expectedOutput).trim();
      const passed = actual === expected;
      if (passed) passedTests += 1;
      results.push({
        input: tc.isHidden ? '[hidden]' : tc.input,
        expected: tc.isHidden ? '[hidden]' : expected,
        actual: tc.isHidden ? (passed ? 'Passed' : 'Failed') : actual,
        passed,
      });
    } catch (err) {
      lastStderr = err.message || 'Execution error';
      results.push({
        input: tc.isHidden ? '[hidden]' : tc.input,
        expected: tc.isHidden ? '[hidden]' : tc.expectedOutput,
        actual: `Error: ${lastStderr}`,
        passed: false,
      });
    }
  }

  return {
    passedTests,
    totalTests: testCases.length,
    executionTimeMs: Date.now() - start,
    results,
    stderr: lastStderr,
  };
}

module.exports = { executeSandboxedCode };
