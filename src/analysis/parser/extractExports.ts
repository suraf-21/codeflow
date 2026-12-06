import * as ts from 'typescript';
import type { ExportSymbolInfo } from '../../types/file';

function hasExportModifier(node: ts.Node): boolean {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
  return Boolean(modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword));
}

function hasDefaultModifier(node: ts.Node): boolean {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
  return Boolean(modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword));
}

function getLine(sourceFile: ts.SourceFile, pos: number): number {
  return sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
}

export function extractExports(sourceFile: ts.SourceFile): ExportSymbolInfo[] {
  const exportsList: ExportSymbolInfo[] = [];

  for (const stmt of sourceFile.statements) {
    const line = getLine(sourceFile, stmt.getStart(sourceFile));

    if (ts.isFunctionDeclaration(stmt) && hasExportModifier(stmt)) {
      const isDef = hasDefaultModifier(stmt);
      exportsList.push({
        name: stmt.name?.text ?? (isDef ? 'default' : 'anonymousFunction'),
        kind: isDef ? 'default' : 'function',
        line,
        isTypeOnly: false,
      });
    } else if (ts.isClassDeclaration(stmt) && hasExportModifier(stmt)) {
      const isDef = hasDefaultModifier(stmt);
      exportsList.push({
        name: stmt.name?.text ?? (isDef ? 'default' : 'anonymousClass'),
        kind: isDef ? 'default' : 'class',
        line,
        isTypeOnly: false,
      });
    } else if (ts.isVariableStatement(stmt) && hasExportModifier(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (ts.isIdentifier(decl.name)) {
          exportsList.push({
            name: decl.name.text,
            kind: 'variable',
            line: getLine(sourceFile, decl.getStart(sourceFile)),
            isTypeOnly: false,
          });
        }
      }
    } else if (ts.isInterfaceDeclaration(stmt) && hasExportModifier(stmt)) {
      exportsList.push({
        name: stmt.name.text,
        kind: 'interface',
        line,
        isTypeOnly: true,
      });
    } else if (ts.isTypeAliasDeclaration(stmt) && hasExportModifier(stmt)) {
      exportsList.push({
        name: stmt.name.text,
        kind: 'type',
        line,
        isTypeOnly: true,
      });
    } else if (ts.isExportAssignment(stmt)) {
      const exprName = ts.isIdentifier(stmt.expression) ? stmt.expression.text : 'default';
      exportsList.push({
        name: exprName,
        kind: 'default',
        line,
        isTypeOnly: false,
      });
    } else if (ts.isExportDeclaration(stmt)) {
      if (stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
        for (const el of stmt.exportClause.elements) {
          exportsList.push({
            name: el.name.text,
            kind: 're-export',
            line: getLine(sourceFile, el.getStart(sourceFile)),
            isTypeOnly: Boolean(stmt.isTypeOnly || el.isTypeOnly),
          });
        }
      } else if (!stmt.exportClause && stmt.moduleSpecifier) {
        exportsList.push({
          name: '*',
          kind: 're-export',
          line,
          isTypeOnly: Boolean(stmt.isTypeOnly),
        });
      }
    }
  }

  return exportsList;
}