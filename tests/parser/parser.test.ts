import { describe, expect, it } from 'vitest';
import { parseSourceUnit } from '../../src/analysis/parser/parseFile';
import { extractRawImports } from '../../src/analysis/parser/extractImports';
import { extractExports } from '../../src/analysis/parser/extractExports';
import { extractFunctions } from '../../src/analysis/parser/extractFunctions';
import { extractClasses } from '../../src/analysis/parser/extractClasses';

describe('Source Parser & AST Extractors', () => {
  it('extracts static imports, dynamic imports, and CommonJS require calls', () => {
    const unit = parseSourceUnit({
      path: 'src/entry.ts',
      name: 'entry.ts',
      extension: '.ts',
      sizeBytes: 300,
      content: `
        import React, { useState } from 'react';
        import { helperA, helperB as b } from './utils/helpers';
        const cfg = require('./config.cjs');
        async function loadLazy() {
          await import('./lazyModule');
        }
      `,
    });

    expect(unit.sourceFile).not.toBeNull();
    const imports = extractRawImports(unit.sourceFile!);
    expect(imports).toHaveLength(4);
    expect(imports[0]?.sourceSpecifier).toBe('react');
    expect(imports[0]?.importedSymbols).toEqual(['React', 'useState']);
    expect(imports[1]?.sourceSpecifier).toBe('./utils/helpers');
    expect(imports[2]?.sourceSpecifier).toBe('./config.cjs');
    expect(imports[3]?.sourceSpecifier).toBe('./lazyModule');
    expect(imports[3]?.isDynamic).toBe(true);
  });

  it('extracts named, default, variable, interface, and re-exported symbols', () => {
    const unit = parseSourceUnit({
      path: 'src/api.ts',
      name: 'api.ts',
      extension: '.ts',
      sizeBytes: 350,
      content: `
        export interface UserDTO { id: string; }
        export const API_VERSION = 'v1';
        export function fetchUser() { return null; }
        export default class ApiClient {}
        export { formatDate } from './date';
      `,
    });

    const exportsList = extractExports(unit.sourceFile!);
    expect(exportsList.map((e) => e.name)).toEqual([
      'UserDTO',
      'API_VERSION',
      'fetchUser',
      'ApiClient',
      'formatDate',
    ]);
    expect(exportsList[0]?.isTypeOnly).toBe(true);
    expect(exportsList[3]?.kind).toBe('default');
  });

  it('extracts function declarations, arrow functions, function expressions, class methods, parameters, return types, and call expressions', () => {
    const unit = parseSourceUnit({
      path: 'src/auth.ts',
      name: 'auth.ts',
      extension: '.ts',
      sizeBytes: 500,
      content: `
        export function loginUser(username: string, password: string): boolean {
          validateUser(username);
          createSession(username);
          return true;
        }

        const validateUser = (name: string): void => {
          console.log(name);
        };

        const createSession = function (user: string) {
          return { user };
        };

        export class AuthManager {
          logout(sessionId: string): void {
            clearToken(sessionId);
          }
        }
      `,
    });

    const exportsList = extractExports(unit.sourceFile!);
    const classes = extractClasses(unit.sourceFile!, unit.fileId, unit.path);
    const functions = extractFunctions(unit.sourceFile!, unit.fileId, unit.path, exportsList);

    expect(classes).toHaveLength(1);
    expect(classes[0]?.name).toBe('AuthManager');
    expect(classes[0]?.methods).toEqual(['logout']);

    expect(functions).toHaveLength(4);
    const loginFn = functions.find((f) => f.name === 'loginUser');
    expect(loginFn).toBeDefined();
    expect(loginFn?.exported).toBe(true);
    expect(loginFn?.returnType).toBe('boolean');
    expect(loginFn?.parameters).toEqual(['username: string', 'password: string']);
    expect(loginFn?.calls.map((c) => c.calleeName)).toEqual(['validateUser', 'createSession']);

    const logoutFn = functions.find((f) => f.name === 'logout');
    expect(logoutFn?.kind).toBe('method');
    expect(logoutFn?.className).toBe('AuthManager');
  });

  it('handles malformed syntax gracefully without throwing', () => {
    const unit = parseSourceUnit({
      path: 'src/broken.ts',
      name: 'broken.ts',
      extension: '.ts',
      sizeBytes: 80,
      content: `export function broken( { const x = ;`,
    });

    expect(unit.sourceFile).not.toBeNull();
    expect(unit.diagnostics.length).toBeGreaterThan(0);
    expect(unit.diagnostics[0]?.severity).toBe('warning');
  });
});