import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import vm from 'node:vm';
import ts from 'typescript';

// Load server modules with explicit SDK doubles; no credentials or live writes.
export const load = (filename, mocks) => {
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const compiledModule = { exports: {} };
  const localRequire = name => Object.hasOwn(mocks, name) ? mocks[name] : require(name);
  vm.runInThisContext(`(function(require, module, exports) { ${source}\n})`, { filename })(localRequire, compiledModule, compiledModule.exports);
  return compiledModule.exports;
};
