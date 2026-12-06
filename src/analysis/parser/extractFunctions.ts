import * as ts from 'typescript';
import type { ExportSymbolInfo, FunctionCall, FunctionInfo } from '../../types/file';

function hasExportModifier(node: ts.Node): boolean {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
  return Boolean(modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword));
}

function hasAsyncModifier(node: ts.Node): boolean {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
  return Boolean(modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword));
}

function getLine(sourceFile: ts.SourceFile, pos: number): number {
  return sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
}

function formatParams(
  params: ts.NodeArray<ts.ParameterDeclaration>,
  sourceFile: ts.SourceFile
): string[] {
  return params.map((p) => {
    const paramName = p.name.getText(sourceFile);
    const opt = p.questionToken ? '?' : '';
    const typeStr = p.type ? `: ${p.type.getText(sourceFile)}` : '';
    return `${paramName}${opt}${typeStr}`;
  });
}

function collectDirectCalls(
  body: ts.Node | undefined,
  sourceFile: ts.SourceFile,
  callerId: string,
  callerName: string
): FunctionCall[] {
  if (!body) return [];
  const calls: FunctionCall[] = [];

  function walkCalls(node: ts.Node): void {
    // Do not descend into nested function bodies; nested functions get their own FunctionInfo
    if (
      node !== body &&
      (ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node) ||
        ts.isMethodDeclaration(node))
    ) {
      return;
    }

    if (ts.isCallExpression(node)) {
      let calleeName: string | null = null;
      if (ts.isIdentifier(node.expression)) {
        calleeName = node.expression.text;
      } else if (ts.isPropertyAccessExpression(node.expression)) {
        calleeName = node.expression.name.text;
      }

      if (calleeName && calleeName !== 'require') {
        const line = getLine(sourceFile, node.getStart(sourceFile));
        calls.push({
          id: `${callerId}:call:${calleeName}:${line}:${calls.length}`,
          callerId,
          callerName,
          calleeName,
          calleeId: null,
          targetFileId: null,
          line,
          resolutionStatus: 'unresolved',
        });
      }
    }

    ts.forEachChild(node, walkCalls);
  }

  walkCalls(body);
  return calls;
}

export function extractFunctions(
  sourceFile: ts.SourceFile,
  fileId: string,
  filePath: string,
  exportsList: ExportSymbolInfo[]
): FunctionInfo[] {
  const exportedNames = new Set(
    exportsList.filter((e) => !e.isTypeOnly).map((e) => e.name)
  );
  const functions: FunctionInfo[] = [];

  function addFunctionEntry(params: {
    name: string;
    kind: FunctionInfo['kind'];
    startPos: number;
    endPos: number;
    parameters: ts.NodeArray<ts.ParameterDeclaration>;
    returnTypeNode?: ts.TypeNode;
    body?: ts.Node;
    exported: boolean;
    async: boolean;
    className?: string;
  }): void {
    const startLine = getLine(sourceFile, params.startPos);
    const endLine = getLine(sourceFile, params.endPos);
    const id = `${fileId}:fn:${params.className ? `${params.className}.` : ''}${params.name}:${startLine}`;
    const calls = collectDirectCalls(params.body, sourceFile, id, params.name);

    functions.push({
      id,
      name: params.name,
      fileId,
      filePath,
      kind: params.kind,
      className: params.className,
      startLine,
      endLine,
      parameters: formatParams(params.parameters, sourceFile),
      returnType: params.returnTypeNode ? params.returnTypeNode.getText(sourceFile) : null,
      calls,
      exported: params.exported || exportedNames.has(params.name),
      async: params.async,
    });
  }

  function visit(node: ts.Node, currentClass?: string): void {
    if (ts.isClassDeclaration(node)) {
      const clsName = node.name?.text ?? 'AnonymousClass';
      for (const member of node.members) {
        if (ts.isMethodDeclaration(member) && member.name) {
          const methodName = member.name.getText(sourceFile);
          addFunctionEntry({
            name: methodName,
            kind: 'method',
            startPos: member.getStart(sourceFile),
            endPos: member.getEnd(),
            parameters: member.parameters,
            returnTypeNode: member.type,
            body: member.body,
            exported: hasExportModifier(node),
            async: hasAsyncModifier(member),
            className: clsName,
          });
        }
      }
      ts.forEachChild(node, (child) => visit(child, clsName));
      return;
    }

    if (ts.isFunctionDeclaration(node)) {
      const fnName = node.name?.text ?? 'defaultExportFunction';
      addFunctionEntry({
        name: fnName,
        kind: 'declaration',
        startPos: node.getStart(sourceFile),
        endPos: node.getEnd(),
        parameters: node.parameters,
        returnTypeNode: node.type,
        body: node.body,
        exported: hasExportModifier(node),
        async: hasAsyncModifier(node),
        className: currentClass,
      });
    } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const parentStmt = node.parent?.parent;
      const isStmtExported = Boolean(parentStmt && hasExportModifier(parentStmt));
      const fnName = node.name.text;

      if (ts.isArrowFunction(node.initializer)) {
        addFunctionEntry({
          name: fnName,
          kind: 'arrow',
          startPos: node.getStart(sourceFile),
          endPos: node.initializer.getEnd(),
          parameters: node.initializer.parameters,
          returnTypeNode: node.initializer.type,
          body: node.initializer.body,
          exported: isStmtExported,
          async: hasAsyncModifier(node.initializer),
          className: currentClass,
        });
      } else if (ts.isFunctionExpression(node.initializer)) {
        addFunctionEntry({
          name: fnName,
          kind: 'expression',
          startPos: node.getStart(sourceFile),
          endPos: node.initializer.getEnd(),
          parameters: node.initializer.parameters,
          returnTypeNode: node.initializer.type,
          body: node.initializer.body,
          exported: isStmtExported,
          async: hasAsyncModifier(node.initializer),
          className: currentClass,
        });
      }
    }

    ts.forEachChild(node, (child) => visit(child, currentClass));
  }

  visit(sourceFile);
  return functions;
}