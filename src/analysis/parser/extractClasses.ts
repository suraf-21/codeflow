import * as ts from 'typescript';
import type { ClassInfo } from '../../types/file';

function hasExportModifier(node: ts.Node): boolean {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
  return Boolean(modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword));
}

function getLine(sourceFile: ts.SourceFile, pos: number): number {
  return sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
}

export function extractClasses(
  sourceFile: ts.SourceFile,
  fileId: string,
  filePath: string
): ClassInfo[] {
  const classes: ClassInfo[] = [];

  function visit(node: ts.Node): void {
    if (ts.isClassDeclaration(node)) {
      const name = node.name?.text ?? 'AnonymousClass';
      const methods: string[] = [];
      let superClass: string | null = null;

      if (node.heritageClauses) {
        for (const clause of node.heritageClauses) {
          if (clause.token === ts.SyntaxKind.ExtendsKeyword && clause.types[0]) {
            superClass = clause.types[0].expression.getText(sourceFile);
          }
        }
      }

      for (const member of node.members) {
        if (ts.isMethodDeclaration(member) && member.name) {
          methods.push(member.name.getText(sourceFile));
        }
      }

      classes.push({
        id: `${fileId}:class:${name}:${getLine(sourceFile, node.getStart(sourceFile))}`,
        name,
        fileId,
        filePath,
        startLine: getLine(sourceFile, node.getStart(sourceFile)),
        endLine: getLine(sourceFile, node.getEnd()),
        methods,
        superClass,
        exported: hasExportModifier(node),
      });
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return classes;
}